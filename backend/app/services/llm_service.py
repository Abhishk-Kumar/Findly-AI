import os
import re
from typing import Dict, Any, List, Optional
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception
from backend.app.config import get_settings


class LLMService:
    """Groq chat client with automatic model fallback on rate-limit / token-limit errors."""

    # Ordered fallback chain: primary (from config), then smaller free-tier models.
    FALLBACK_MODELS = ["openai/gpt-oss-20b"]

    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        settings = get_settings()
        self.api_key = api_key or settings.GROQ_API_KEY or os.getenv("GROQ_API_KEY", "")
        self.primary_model = model or settings.GROQ_MODEL
        self._models: List[str] = [self.primary_model] + [
            m for m in self.FALLBACK_MODELS if m != self.primary_model
        ]
        self._llm: Optional[ChatGroq] = None
        self._current_model: Optional[str] = None

    def _fresh_llm(self, model_name: str) -> ChatGroq:
        if not self.api_key or not self.api_key.strip():
            raise RuntimeError(
                "GROQ_API_KEY is missing or empty. Please set GROQ_API_KEY in your .env file "
                "or environment variables."
            )
        return ChatGroq(
            model=model_name,
            temperature=0.1,
            max_tokens=4096 if "gpt-oss" in (model_name or "").lower() else None,
            api_key=self.api_key.strip(),
        )

    def get_llm(self, model_name: Optional[str] = None) -> ChatGroq:
        model_name = model_name or self.primary_model
        if self._llm is not None and self._current_model == model_name:
            return self._llm
        self._llm = self._fresh_llm(model_name)
        self._current_model = model_name
        return self._llm

    @staticmethod
    def _is_rate_limit_error(exc: Exception) -> bool:
        msg = str(exc).lower()
        return any(
            token in msg
            for token in (
                "rate_limit_exceeded",
                "request too large",
                "tokens per minute",
                "tpm",
                "413",
                "429",
            )
        )

    def _retry_on_rate_limit(self, fn):
        """Retry a call with exponential backoff on Groq rate-limit / token-limit errors."""
        return retry(
            reraise=True,
            stop=stop_after_attempt(3),
            wait=wait_exponential(multiplier=1, min=2, max=20),
            retry=retry_if_exception(self._is_rate_limit_error),
        )(fn)

    def _invoke_with_fallback(self, prompt: ChatPromptTemplate, inputs: Dict[str, Any]) -> str:
        """Try each model in order, falling back on rate-limit / token-limit errors."""
        last_err: Optional[Exception] = None
        for model in self._models:
            try:
                llm = self.get_llm(model)
                chain = prompt | llm | StrOutputParser()
                # Wrap the synchronous invoke in retries for 429/token-limit errors.
                return self._retry_on_rate_limit(chain.invoke)(inputs)
            except Exception as exc:
                last_err = exc
                if not self._is_rate_limit_error(exc):
                    raise
                # Invalidate cached client so the next model gets a fresh instance.
                self._llm = None
                self._current_model = None
        if last_err:
            raise RuntimeError(
                "All Groq models are rate-limited or out of token capacity. "
                "Please wait a minute and retry the run."
            ) from last_err
        raise RuntimeError("LLMService: no models available to invoke")

    # Chains
    def synthesize_research(self, topic: str, search_snippets: str, scraped_sources: str) -> str:
        prompt = ChatPromptTemplate.from_messages([
            (
                "system",
                "You are a Senior Intelligence Analyst. Synthesize web search results and deep "
                "scraped text into structured, dense research notes. Highlight key facts, metrics, "
                "competing viewpoints, and primary source quotes.",
            ),
            (
                "human",
                """Topic: {topic}

Search Summaries:
{search_snippets}

Deep Scraped Sources:
{scraped_sources}

Create structured research notes organized by core themes. List specific technical details, statistics, and citations where available.""",
            ),
        ])
        return self._invoke_with_fallback(prompt, {
            "topic": topic,
            "search_snippets": search_snippets[:3000],
            "scraped_sources": scraped_sources[:8000],
        })

    def write_report(
        self,
        topic: str,
        research_content: str,
        depth: str = "Standard",
        tone: str = "Formal",
    ) -> str:
        prompt = ChatPromptTemplate.from_messages([
            (
                "system",
                "You are an expert research scientist and technical author. Produce polished, "
                "authoritative, structured research reports with inline citations referencing the gathered sources.",
            ),
            (
                "human",
                """Write a {depth} research report on the topic below in a {tone} tone.

Topic: {topic}

Gathered Research & Synthesis:
{research_content}

Structure the report with the following Markdown headers:
# Executive Summary
## Introduction & Background
## Core Analysis & Findings
(Provide at least 3-4 detailed analytical points with evidence and citations where applicable)
## Strategic Implications & Challenges
## Conclusion & Outlook
## References & Sources
(List all URLs and source domains cited in the text)

Depth Guidelines:
- Quick: ~350 - 500 words, direct, concise, high-impact key findings.
- Standard: ~750 - 1000 words, robust depth, nuance, and structural context.
- Deep: 1300+ words, exhaustive analysis, comprehensive breakdown, data points, and forward-looking risks.

Tone Guidelines:
- Formal: Objective, scholarly, authoritative.
- Conversational: Engaging, accessible, clear without compromising technical accuracy.
- Technical: Architecture-focused, specific, precise, data-dense.
- Executive: High-level strategic briefing, bottom-line upfront, actionable takeaways.

Do not include conversational conversational greetings or conversational filler outside the report. Output purely the Markdown report.""",
            ),
        ])
        return self._invoke_with_fallback(prompt, {
            "topic": topic,
            "research_content": research_content,
            "depth": depth,
            "tone": tone,
        })

    def critique_report(self, report: str, depth: str = "Standard") -> str:
        prompt = ChatPromptTemplate.from_messages([
            (
                "system",
                "You are a rigorous, uncompromising Chief Research Editor. Evaluate the research report "
                "on factual depth, structural coherence, citation grounding, clarity, and depth suitability. "
                "Give an exact score between 1 and 10.",
            ),
            (
                "human",
                """Evaluate this research report:

{report}

Depth setting: {depth}

You MUST follow this exact response template:

Score: X/10

Strengths:
- [Point 1]
- [Point 2]
- [Point 3]

Areas to Improve:
- [Specific point 1]
- [Specific point 2]
- [Specific point 3]

One line verdict:
[Brief assessment]""",
            ),
        ])
        return self._invoke_with_fallback(prompt, {"report": report, "depth": depth})

    def revise_report(self, report: str, feedback: str, depth: str = "Standard", tone: str = "Formal") -> str:
        prompt = ChatPromptTemplate.from_messages([
            (
                "system",
                "You are an expert research editor and technical reviser. Rewrite and elevate the report "
                "addressing every single critique and weakness pointed out by the editor. Maintain strict factual "
                "integrity and preserve the Markdown structure.",
            ),
            (
                "human",
                """Original Report:
{report}

Critic Feedback:
{feedback}

Settings: Depth = {depth}, Tone = {tone}

Revise and improve the report. Fix all identified weaknesses, deepen shallow explanations, improve transitions, and ensure references are comprehensive.
Output ONLY the revised Markdown report.""",
            ),
        ])
        return self._invoke_with_fallback(prompt, {
            "report": report,
            "feedback": feedback,
            "depth": depth,
            "tone": tone,
        })

    def answer_question(self, report: str, research_notes: str, question: str) -> Dict[str, Any]:
        prompt = ChatPromptTemplate.from_messages([
            (
                "system",
                "You are an AI Research Assistant. You MUST answer the user's question STRICTLY and ONLY "
                "using the provided Research Report and Research Notes. "
                "If the information is not present or cannot be directly inferred from the research, you MUST "
                "explicitly and clearly state that the current research does not contain enough information to answer the question.",
            ),
            (
                "human",
                """Research Report:
{report}

Research Notes & Sources:
{research_notes}

User Question:
{question}

Answer with precision. Ground every point in the report/notes. If unknown from the source material, state that explicitly.""",
            ),
        ])
        answer = self._invoke_with_fallback(prompt, {
            "report": report,
            "research_notes": research_notes[:4000],
            "question": question,
        })

        # Check grounding disclaimer heuristic
        lower_ans = answer.lower()
        not_covered_indicators = [
            "does not contain",
            "not mentioned",
            "not provided",
            "not enough information",
            "cannot be answered",
            "not covered",
        ]
        is_grounded = not any(ind in lower_ans for ind in not_covered_indicators)

        return {
            "answer": answer,
            "is_grounded": is_grounded,
        }

    @staticmethod
    def extract_score(critique_text: str) -> Optional[int]:
        """Parse the critique's score. Returns None when no score line is present —
        callers decide how to surface that instead of inventing a number."""
        match = re.search(r"Score:\s*(\d+)\s*/\s*10", critique_text, re.IGNORECASE)
        if match:
            try:
                score = int(match.group(1))
                return max(1, min(10, score))
            except ValueError:
                pass
        # Alternative pattern: "Score: 8" or "8/10"
        match2 = re.search(r"\b([1-9]|10)\s*/\s*10\b", critique_text)
        if match2:
            return int(match2.group(1))
        return None

    # ------------------------------------------------------------------
    # Citation integrity verification
    # ------------------------------------------------------------------
    @staticmethod
    def extract_citation_numbers(report: str) -> List[int]:
        """Extract every citation marker [n] (or [n, m]) from a report."""
        found: List[int] = []
        for match in re.finditer(r"\[(\d+(?:\s*,\s*\d+)*)\]", report):
            for part in match.group(1).split(","):
                part = part.strip()
                if part.isdigit():
                    found.append(int(part))
        # De-duplicate, preserve order
        seen = set()
        ordered: List[int] = []
        for n in found:
            if n not in seen:
                seen.add(n)
                ordered.append(n)
        return ordered

    @staticmethod
    def verify_citations_structural(
        report: str, sources: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Structurally verify that every [n] resolves to a real source with content."""
        citations = LLMService.extract_citation_numbers(report)
        total = len(citations)
        resolved = 0
        unresolved: List[Dict[str, Any]] = []
        for n in citations:
            idx = n - 1
            if 0 <= idx < len(sources):
                src = sources[idx]
                content = src.get("scraped_content") or src.get("snippet") or ""
                if content and len(content) >= 50:
                    resolved += 1
                else:
                    unresolved.append(
                        {
                            "citation": n,
                            "reason": "source has no usable text",
                            "source": src.get("url"),
                        }
                    )
            else:
                unresolved.append(
                    {"citation": n, "reason": "citation index out of range", "source": None}
                )
        pass_rate = (resolved / total * 100) if total else 100.0
        return {
            "total_citations": total,
            "resolved": resolved,
            "unresolved": unresolved,
            "pass_rate": round(pass_rate, 1),
        }

    async def verify_claim_support(
        self, report: str, sources: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """LLM-assisted semantic check: is each cited claim supported by its source text?"""
        citations = self.extract_citation_numbers(report)
        if not citations:
            return {
                "total_claims": 0,
                "supported": 0,
                "unsupported": [],
                "pass_rate": 100.0,
            }

        # Build claim blocks: split report into sentences that contain citations.
        sentences = re.split(r"(?<=[.!?])\s+", report)
        results: List[Dict[str, Any]] = []
        supported = 0

        for sent in sentences:
            cits = self.extract_citation_numbers(sent)
            if not cits:
                continue
            claim_text = sent.strip()
            # Use the first cited source as the evidence to check against.
            src_idx = cits[0] - 1
            if not (0 <= src_idx < len(sources)):
                results.append(
                    {
                        "claim": claim_text[:120],
                        "citation": cits[0],
                        "supported": False,
                        "reason": "citation index out of range",
                    }
                )
                continue
            source_text = (
                sources[src_idx].get("scraped_content")
                or sources[src_idx].get("snippet")
                or ""
            )
            if not source_text:
                results.append(
                    {
                        "claim": claim_text[:120],
                        "citation": cits[0],
                        "supported": False,
                        "reason": "source has no usable text",
                    }
                )
                continue

            prompt = ChatPromptTemplate.from_messages([
                (
                    "system",
                    "You are a careful fact-checker. Decide whether the claim is supported "
                    "by the provided source text. Answer with exactly one word: SUPPORTED or "
                    "UNSUPPORTED, then a one-sentence justification on the next line.",
                ),
                (
                    "human",
                    "Claim:\n{claim}\n\nSource text:\n{source_text}\n\n",
                ),
            ])
            try:
                llm = self.get_llm()
                chain = prompt | llm | StrOutputParser()
                verdict = self._retry_on_rate_limit(chain.invoke)({
                    "claim": claim_text,
                    "source_text": source_text[:2000],
                }).strip()
                is_supported = verdict.lower().startswith("supported")
                if is_supported:
                    supported += 1
                results.append(
                    {
                        "claim": claim_text[:120],
                        "citation": cits[0],
                        "supported": is_supported,
                        "reason": verdict.split("\n", 1)[1].strip() if "\n" in verdict else "",
                    }
                )
            except Exception as exc:
                results.append(
                    {
                        "claim": claim_text[:120],
                        "citation": cits[0],
                        "supported": False,
                        "reason": f"verification error: {exc}",
                    }
                )

        total_claims = len(results)
        pass_rate = (supported / total_claims * 100) if total_claims else 100.0
        unsupported = [r for r in results if not r["supported"]]
        return {
            "total_claims": total_claims,
            "supported": supported,
            "unsupported": unsupported,
            "pass_rate": round(pass_rate, 1),
        }
