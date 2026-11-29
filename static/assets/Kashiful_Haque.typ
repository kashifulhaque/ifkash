#set text(font: "Crimson Pro")
#let cardo_headings = text.with(font: "Cardo", size: 0.8em)
#let cardo = text.with(font: "Cardo", size: 1em)

#show link: underline
#set page(margin: (x: 0.9cm, y: 1.3cm))
#set par(justify: true)

= #cardo_headings[Kashiful Haque]
+91 8240868544 • #link("mailto:me@ifkash.dev")[me\@ifkash.dev] • #link("https://github.com/kashifulhaque")[github] • #link("https://hf.co/ifkash")[huggingface] • #link("https://www.linkedin.com/in/kashifulhaque")[linkedin] • #link("https://ifkash.dev")[ifkash.dev]

ML Engineer with 4 YOE shipping production LLM systems: agent runtimes, hybrid retrieval and fine-tuned LLMs. Pre-trained a 360M LLaMA from scratch, aligned Llama-3.2 3B with ORPO, and built an LLM inference engine in C++. Targeting pre-training, RL post-training, and GPU inference roles.

= #cardo_headings[Work Experience]

*#cardo[wand.ai]* #h(1fr) _Bangalore_ \
_Backend AI / ML Engineer_ #h(1fr) 11/2025 -- Present \
- Built Temporal-backed agent scheduling in Go: schedule APIs, overlap policies and Kafka events.
- Hardened the agent loop: context compaction, tool-argument validation, prompt-injection-safe attachments.
- Implemented deferred OAuth/OIDC credentials: a spec transpiler emits auth gateways, OAuth triggers, and token refresh.
- Added dynamic tools that agents define in the workflow spec and execute against workflow state variables at runtime.

*#cardo[American Express]* #h(1fr) _Bangalore_ \
_Engineer III_ #h(1fr) 02/2025 -- 11/2025 \
- Built live Webex captioning: Webex webhooks launch headless Chromium running the browser-only Webex SDK, which streams transcripts through Node.js into Redis in real time.
- Contributed to an incident assistant that merged captions, Slack, and an internal portal into 5-minute LLM summaries.
- Replaced Confluence search with hybrid retrieval over 200k+ incident runbooks: a chunk, keyword, and embedding ingestion pipeline feeds Elasticsearch BM25 + vector search; cut p95 query latency from 30s+ to under 2s.

*#cardo[Fiery]* #h(1fr) _Bangalore_ \
_Associate Software Engineer_ #h(1fr) 01/2023 -- 02/2025 \
- Built Fiery Scribe: turns customer print requests into real-life prints. Finetuned LLM tool calls for prints, then to an in-browser ModernBERT classifier with the LLM only verifying.
- Built Fiery Chat, a hackathon winner that became internal and customer-facing products; fixed acronym hallucinations with QLoRA SFT on a hand-curated dataset, merged into a 7B model.
- Served models via vLLM on T4 clusters (customers) and on 4x 1080 Ti (internal); trained on a node of RTX 4070 Ti Super.

= #cardo_headings[ML Engineering Work]

*#cardo[RL Computer Use: GRPO post-training for browser agents]* •
#link("https://rl.ifkash.dev/projects/rl-computer-use")[project] •
#link("https://github.com/weights-and-wires/RL-ComputerUse")[github] \
- RL post-trained Qwen3-VL-4B to use web UIs from screenshots alone (pixel clicks, typing, drags) on MiniWoB++ with a from-scratch GRPO trainer: vLLM rollouts, LoRA, dynamic sampling, and a ratio cap; 4 single-GPU runs, about \$120.
- Lifted success on all 117 MiniWoB++ tasks from 50% (base) to 72% and on held-out tasks from 65% to 80%, with no task reliably worse; the cap and a dual clip ended a 3.2e6 importance-ratio blow-up (max grad norm 3,710 to 0.42).

*#cardo[Llama-3.2 3B Politeness Alignment using ORPO]* •
#link("https://huggingface.co/weights-and-wires/Llama-3.2-3B-Polite-ORPO")[hf] •
#link("https://blog.ifkash.dev/teaching-llama-3-to-be-polite")[blog] \
- Applied ORPO with TRL + Unsloth to align Llama-3.2 3B to a behavioral policy (respond politely or refuse).
- Built a 32k-row behavior preference dataset; validated convergence via reward margins and log-prob dynamics in W&B.

*#cardo[banana.cpp: LLM Inference Engine in C++]* • 
#link("https://github.com/kashifulhaque/banana.cpp")[github] \
- Inference engine with KV-cache, speculative decoding, and continuous batching; 10x speedup via CPU parallelization and fused kernel optimizations.

*#cardo[smol-llama: 360M LLM pre-training]* • #link("https://github.com/weights-and-wires/smol-llama")[github] • #link("https://huggingface.co/weights-and-wires/smol-llama")[hf] •
#link("https://api.wandb.ai/links/dotslasha/lydqsle8")[wandb] •
#link("https://blog.ifkash.dev/smol-llama-pretraining")[blog] \
- Trained a 360M LLaMA from scratch in PyTorch with GQA, RoPE, RMSNorm, and SwiGLU on 6B tokens (H100, 75K tok/s).
*#cardo[Micro-Llama: bare-metal inference on RP2040]* • #link("https://github.com/weights-and-wires/vicharak-llm")[github] • #link("https://huggingface.co/weights-and-wires/vicharak-micro-llama")[hf] •
#link("https://api.wandb.ai/links/dotslasha/9zs6fx7t")[wandb] \
- Trained a 213K-param LLaMA on TinyStories (JAX/Flax); bare-metal greedy inference in C on RP2040 (264KB SRAM).

= #cardo_headings[Education]

*#cardo[IIT Madras]* \
BS, _Data Science and Applications_ #h(1fr) 2020 -- 2024

= #cardo_headings[Skills]

- Python, C++, Rust, Go
- PyTorch, FlashAttention, CUDA, vLLM, SGLang, Ray Serve, gRPC, TRL, QLoRA, Docker, Kubernetes, Redis, PostgreSQL
