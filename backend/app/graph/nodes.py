import time
from typing import Dict, Any, List
from backend.app.graph.state import ResearchState, SourceMetadata
from backend.app.services.tavily_service import TavilyService
from backend.app.services.scraper_service import ScraperService
from backend.app.services.llm_service import LLMService


# Maps UI source-type choices to the domains Tavily should restrict results to.
SOURCE_TYPE_DOMAINS: Dict[str, List[str]] = {
    "peer-reviewed": [
        "pubmed.ncbi.nlm.nih.gov",
        "ncbi.nlm.nih.gov",
        "nature.com",
        "sciencedirect.com",
        "jamanetwork.com",
        "bmj.com",
        "plos.org",
        "onlinelibrary.wiley.com",
        "tandfonline.com",
    ],
    "preprints": ["arxiv.org", "biorxiv.org", "medrxiv.org", "ssrn.com", "osf.io"],
    "guidance": ["who.int", "fda.gov", "ema.europa.eu", "gov.uk", "europa.eu", "nih.gov"],
    "news": ["reuters.com", "apnews.com", "bbc.com"],
    "academic": [".edu", ".ac.uk", ".ac.in", "scholar.google.com"],
}


def _build_search_query(state: ResearchState) -> str:
    topic = state.get("topic", "").strip()
    sub_questions = [q.strip() for q in state.get("sub_questions", []) if q.strip()]
    if not sub_questions:
        return topic
    return f"{topic} | " + " | ".join(sub_questions[:3])


def _build_domain_filter(state: ResearchState) -> List[str]:
    domains: List[str] = []
    for source_type in state.get("source_types", []):
        key = source_type.strip().lower().replace("_", "-")
        for domain in SOURCE_TYPE_DOMAINS.get(key, []):
            if domain not in domains:
                domains.append(domain)
    return domains


def search_node(state: ResearchState) -> Dict[str, Any]:
    t0 = time.time()
    query = _build_search_query(state)
    include_domains = _build_domain_filter(state)
    tavily = TavilyService()

    try:
        results = tavily.search(query, max_results=6, include_domains=include_domains or None)
    except Exception:
        # No fallback content is invented: surface the real failure to the run.
        raise

    elapsed = round(time.time() - t0, 2)
    timings = state.get("step_timings", {}).copy()
    timings["search"] = elapsed

    return {
        "search_results": results,
        "current_step": "Searching web sources",
        "status": "searching",
        "progress_pct": 20,
        "step_timings": timings,
    }


def source_selection_node(state: ResearchState) -> Dict[str, Any]:
    t0 = time.time()
    search_results = state.get("search_results", [])

    # Pick up to 3 best sources for deep scraping
    selected = search_results[:3]

    elapsed = round(time.time() - t0, 2)
    timings = state.get("step_timings", {}).copy()
    timings["select_sources"] = elapsed

    return {
        "selected_sources": selected,
        "current_step": "Selected top sources for deep extraction",
        "status": "selecting_sources",
        "progress_pct": 35,
        "step_timings": timings,
    }


def scrape_node(state: ResearchState) -> Dict[str, Any]:
    t0 = time.time()
    selected = state.get("selected_sources", [])
    scraped_list: List[SourceMetadata] = []

    for src in selected:
        url = src.get("url", "")
        res = ScraperService.scrape_url(url, timeout=12, max_chars=5000)

        scraped_text = res.get("text")
        scrape_status = res.get("status", "discovered")
        scrape_error = res.get("error")
        # Fallback: when the URL cannot be scraped (blocked, JS-heavy, timeout),
        # still contribute the Tavily snippet so the source is not dropped entirely.
        # Never rescue a source blocked by the SSRF guard — keep it failed.
        is_security_block = bool(scrape_error) and "Security restriction" in str(scrape_error)
        if (not scraped_text or len(scraped_text) < 50) and src.get("snippet") and not is_security_block:
            scraped_text = src.get("snippet")
            scrape_status = "scraped" if scraped_text else "failed"

        source_meta: SourceMetadata = {
            "url": url,
            "title": src.get("title") or res.get("title") or "Source",
            "domain": src.get("domain") or res.get("domain") or "",
            "snippet": src.get("snippet", ""),
            "scraped_content": scraped_text,
            "status": scrape_status,
            "error_reason": scrape_error if scrape_status == "failed" else None,
            "relevance_score": src.get("relevance_score", 0.8),
            "char_count": len(scraped_text) if scraped_text else 0,
        }
        scraped_list.append(source_meta)

    elapsed = round(time.time() - t0, 2)
    timings = state.get("step_timings", {}).copy()
    timings["scrape"] = elapsed

    # Summary of scrape health
    success_count = sum(1 for s in scraped_list if s["status"] == "scraped")
    step_msg = f"Scraped {success_count}/{len(scraped_list)} deep sources successfully"

    return {
        "scraped_content": scraped_list,
        "current_step": step_msg,
        "status": "scraping",
        "progress_pct": 55,
        "step_timings": timings,
    }


def synthesize_node(state: ResearchState) -> Dict[str, Any]:
    t0 = time.time()
    topic = state.get("topic", "")
    search_results = state.get("search_results", [])
    scraped_content = state.get("scraped_content", [])

    search_snippets = "\n\n".join(
        f"[{i+1}] {s.get('title')} ({s.get('url')}):\n{s.get('snippet')}"
        for i, s in enumerate(search_results)
    )

    scraped_texts = "\n\n".join(
        f"--- Source: {s.get('title')} ({s.get('url')}) [Status: {s.get('status')}] ---\n"
        f"{s.get('scraped_content') or s.get('snippet') or 'No content available'}"
        for s in scraped_content
    )

    llm = LLMService()
    # Failures are propagated so the run reports a real error instead of fabricated notes.
    notes = llm.synthesize_research(topic, search_snippets, scraped_texts)

    elapsed = round(time.time() - t0, 2)
    timings = state.get("step_timings", {}).copy()
    timings["synthesize"] = elapsed

    return {
        "synthesized_notes": notes,
        "current_step": "Synthesized multi-source research notes",
        "status": "analyzing",
        "progress_pct": 70,
        "step_timings": timings,
    }


def write_node(state: ResearchState) -> Dict[str, Any]:
    t0 = time.time()
    topic = state.get("topic", "")
    depth = state.get("depth", "Standard")
    tone = state.get("tone", "Formal")
    synthesized_notes = state.get("synthesized_notes", "")

    llm = LLMService()
    # Failures propagate: the runner marks the run failed with the real error message.
    draft = llm.write_report(topic, synthesized_notes, depth=depth, tone=tone)

    elapsed = round(time.time() - t0, 2)
    timings = state.get("step_timings", {}).copy()
    timings["write"] = elapsed

    return {
        "draft_report": draft,
        "final_report": draft,
        "current_step": "Drafted initial research report",
        "status": "writing",
        "progress_pct": 82,
        "step_timings": timings,
    }


def critique_node(state: ResearchState) -> Dict[str, Any]:
    t0 = time.time()
    report = state.get("final_report") or state.get("draft_report", "")
    depth = state.get("depth", "Standard")

    llm = LLMService()
    # No canned critique: a missing/failed LLM call fails the run honestly.
    feedback = llm.critique_report(report, depth=depth)

    score = LLMService.extract_score(feedback)
    if score is None:
        raise ValueError("Critique did not contain a parseable 'Score: N/10' line")

    elapsed = round(time.time() - t0, 2)
    timings = state.get("step_timings", {}).copy()
    timings[f"critique_pass_{state.get('revision_count', 0)}"] = elapsed

    updates = {
        "critique_feedback": feedback,
        "final_score": score,
        "current_step": f"Critique complete — Score: {score}/10",
        "status": "critiquing",
        "progress_pct": 90,
        "step_timings": timings,
    }

    if state.get("initial_score") is None:
        updates["initial_score"] = score
        updates["initial_critique"] = feedback

    return updates


def should_revise_router(state: ResearchState) -> str:
    score = state.get("final_score", 10)
    quality_bar = state.get("quality_bar", 7)
    revision_count = state.get("revision_count", 0)
    max_revisions = state.get("max_revisions", 3)

    if score < quality_bar and revision_count < max_revisions:
        return "revise"
    return "finalize"


def revision_node(state: ResearchState) -> Dict[str, Any]:
    t0 = time.time()
    report = state.get("final_report") or state.get("draft_report", "")
    feedback = state.get("critique_feedback", "")
    depth = state.get("depth", "Standard")
    tone = state.get("tone", "Formal")
    rev_count = state.get("revision_count", 0) + 1

    llm = LLMService()
    improved = llm.revise_report(report, feedback, depth=depth, tone=tone)

    elapsed = round(time.time() - t0, 2)
    timings = state.get("step_timings", {}).copy()
    timings[f"revise_pass_{rev_count}"] = elapsed

    return {
        "final_report": improved,
        "revision_count": rev_count,
        "current_step": f"Completed auto-revision pass {rev_count}/{state.get('max_revisions', 3)}",
        "status": "revising",
        "progress_pct": min(95, 88 + rev_count * 2),
        "step_timings": timings,
    }


def finalize_node(state: ResearchState) -> Dict[str, Any]:
    final_report = state.get("final_report") or state.get("draft_report", "")
    total_words = len(final_report.split()) if final_report else 0

    return {
        "status": "completed",
        "current_step": "Research dossier finalized",
        "progress_pct": 100,
        "total_words": total_words,
    }
