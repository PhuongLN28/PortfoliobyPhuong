"""Bài mẫu lấy từ thiết kế Figma (Blog list + Studio Posts), chỉ để dev/demo.

    python -m app.seed            # thêm bài mẫu (bỏ qua bài đã có theo slug)
    python -m app.seed --remove   # xoá toàn bộ bài mẫu (is_seed = true)

Không chạy trên production. Bài mẫu không có trong migration.
"""

import argparse
from datetime import UTC, datetime

from sqlalchemy import delete, select

from app.db import SessionLocal
from app.models import Category, Post, Status
from app.services import compute_stats

C = Category

TABLES_MD = """\
Construction tender packages are hundreds of pages of scanned PDFs, merged-cell tables and \
handwritten notes. Our goal was simple to state and hard to do: pull every line item into \
structured data, and prove it was correct.

## 1. Normalize before you extract

Merged cells were the biggest source of silent errors. Unmerging and forward-filling values \
before chunking fixed most of the misses we saw in retrieval.

```python
for rng in list(ws.merged_cells.ranges):
    val = ws.cell(rng.min_row, rng.min_col).value
    ws.unmerge_cells(str(rng))
    for row in ws.iter_rows(min_row=rng.min_row, max_row=rng.max_row,
                            min_col=rng.min_col, max_col=rng.max_col):
        for c in row:
            c.value = val
```

## 2. Extract with a schema

Ask the model for JSON that matches a strict schema, one table at a time, and reject anything \
that does not parse. A short prompt with two worked examples beat a long prompt of rules.

## 3. Validate every number

The model never gets the last word. Totals are recomputed, units are checked, and any row that \
disagrees is routed to a human.

> If a number can be checked by arithmetic, check it by arithmetic.

- Recompute sub-totals and grand totals
- Compare quantities against the unit and the item description
- Flag, never silently fix
"""

DEEPSTREAM_MD = """\
Running one model per camera wastes the GPU. DeepStream lets you batch frames from many streams \
into a single inference call.

## How nvstreammux batches

`nvstreammux` collects one frame from each source and pushes a batch downstream. Two settings \
matter most: `batch-size` (set it to the number of sources) and `batched-push-timeout` (how long \
to wait for stragglers before pushing a partial batch).

## The version traps

Most of the pain is not in the pipeline. The driver, CUDA and TensorRT versions must agree with \
the DeepStream release, and a mismatch often shows up as an engine that fails to build.

```bash
nvidia-smi
dpkg -l | grep -E "tensorrt|cuda-toolkit"
```

## What to check first

1. Driver version against the DeepStream release notes
2. TensorRT engine rebuilt after any CUDA upgrade
3. `batch-size` equal to the number of sources
"""

YOLO_MD = """\
A YOLOv8 ONNX export gives you a tensor shaped 84 by 8400: four box values followed by 80 class \
scores for each of 8400 candidate boxes. If you only care about cars, you do not need argmax.

## Read the right row

Instead of taking the best class per box, read the score row for the class you want. In COCO \
that is class 2 for car, so the row is 4 + 2.

```python
preds = outputs[0][0]            # (84, 8400)
car_scores = preds[4 + 2]        # (8400,)
keep = car_scores > 0.25
boxes = preds[:4, keep].T
scores = car_scores[keep]
```

## Then run NMS

Apply non-maximum suppression on the filtered boxes only. It is a small change, and it stops a \
box from being lost to a higher-scoring class that you never wanted.
"""

BGE_MD = """\
Short answer: no. Embedding a table that still has merged cells and multi-line headers gives you \
vectors that match on layout noise, not on meaning.

## Unmerge first

Restore a rectangular grid before anything else, so every cell has its own row and column header.

## Flatten rows into sentences

Turn each row into a key-value sentence such as "Item: Rebar 12 mm; Unit: kg; Quantity: 4,200". \
That reads like text, so an embedding model can use it.

## Let SQL do the math

Do not ask a retriever to add numbers. Keep the rows in a database and let SQL aggregate, while \
the embedding index only finds the right rows.
"""

SPEED_MD = """\
Dashed lane lines give you a ruler painted on the road. If the dash and gap lengths are known, \
you can turn pixels into metres.

## Count frames between dashes

Track a vehicle and note the frame where it crosses each dash. With a fixed frame rate, frames \
between crossings gives elapsed time.

## Interpolate to sub-frame precision

A vehicle rarely crosses a line exactly on a frame. Interpolate between the two frames around \
the crossing to recover the time more precisely.

## Homography for the rest

When the camera is not looking straight down, estimate a homography from the road plane so \
distances stay consistent across the image.

```python
H, _ = cv2.findHomography(image_pts, road_pts_m)
road_xy = cv2.perspectiveTransform(track_pts.reshape(-1, 1, 2), H)
```
"""

QWEN_MD = """\
A free Colab GPU can serve a small open model behind an OpenAI-compatible endpoint. It works, \
with caveats.

## The setup

Run vLLM in the notebook and expose its port through a tunnel. Any client that speaks the \
OpenAI API can then point at the tunnel URL.

```bash
python -m vllm.entrypoints.openai.api_server --model Qwen/Qwen2.5-7B-Instruct
```

## Read the terms first

Colab is meant for interactive use, and its terms limit what you may run on it. Check them \
before you build anything that other people depend on.

## Alternatives

For anything stable, a small rented GPU or a hosted inference provider is cheaper than the time \
you will spend reconnecting a tunnel.
"""

TRIE_MD = """\
OCR output is almost right, which is the hard part. A name that is one character off will miss \
an exact lookup but should still match.

## The answer is both

Use exact match first. It is fast and removes most of the work.

## Filter candidates

For the rest, narrow the candidate set before scoring: a trie on prefixes, or blocking on a \
normalised key.

## Fuzzy score, with a review band

Score the candidates with an edit-distance measure and split the result into three bands: \
accept, reject, and a middle band that goes to a human.

```python
score = 1 - levenshtein(a, b) / max(len(a), len(b))
decision = "accept" if score >= 0.92 else "review" if score >= 0.80 else "reject"
```
"""

DRAFT_JETSON_MD = """\
Notes so far on getting DeepStream running on a Jetson.

## Flash and update

## Pipeline

## Gotchas
"""

DRAFT_SLM_MD = """\
Outline: fine-tuning a small language model to fill CRM records from free-text messages.

## Data

## Training

## Evaluation
"""


def _d(y: int, m: int, d: int) -> datetime:
    return datetime(y, m, d, 9, 0, tzinfo=UTC)


SEED: list[dict] = [
    dict(
        title="Extracting tables from tender documents with LLMs: what actually worked",
        slug="tables-from-tender-docs-llm",
        category=C.llm,
        tags=["LLM", "Document AI", "RAG"],
        excerpt=(
            "Hundreds of pages of scanned bids, merged cells everywhere, and a client who needs "
            "every number to be right. Here is the pipeline: normalize, extract, then validate."
        ),
        seo_description="How we extracted and validated tender tables with LLMs, step by step.",
        subtitle="What worked, what didn’t, and the validation layer that saved the project.",
        content_md=TABLES_MD,
        status=Status.published,
        featured=True,
        published_at=_d(2026, 12, 16),
        reading_minutes=12,
        views=0,
    ),
    dict(
        title="Batching many cameras on one GPU with DeepStream",
        slug="deepstream-batching",
        category=C.edge,
        tags=["Edge AI", "DeepStream"],
        excerpt=(
            "How nvstreammux groups frames from N streams, and the version traps between driver, "
            "CUDA and TensorRT."
        ),
        content_md=DEEPSTREAM_MD,
        status=Status.published,
        published_at=_d(2026, 12, 14),
        reading_minutes=8,
        views=1284,
    ),
    dict(
        title="Keeping only cars: filtering YOLO ONNX outputs",
        slug="yolo-onnx-single-class",
        category=C.cv,
        tags=["Computer Vision", "YOLO", "ONNX"],
        excerpt=(
            "Read the right column of the 84×8400 output instead of argmax, then NMS. Small "
            "change, fewer missed cars."
        ),
        content_md=YOLO_MD,
        status=Status.published,
        published_at=_d(2026, 12, 12),
        reading_minutes=5,
        views=2031,
    ),
    dict(
        title="Should you embed messy tables with BGE-M3?",
        slug="bge-m3-messy-tables",
        category=C.llm,
        tags=["LLM", "RAG", "Embeddings"],
        excerpt=(
            "Short answer: no. Unmerge, flatten rows into key–value sentences, and let SQL do "
            "the math."
        ),
        content_md=BGE_MD,
        status=Status.published,
        published_at=_d(2026, 12, 10),
        reading_minutes=7,
        views=1560,
    ),
    dict(
        title="Measuring vehicle speed from dashed lane lines",
        slug="vehicle-speed-lane-lines",
        category=C.cv,
        tags=["Computer Vision", "Homography"],
        excerpt=(
            "Frame counting, sub-frame interpolation and homography: turning pixels into km/h "
            "you can trust."
        ),
        content_md=SPEED_MD,
        status=Status.published,
        published_at=_d(2026, 11, 28),
        reading_minutes=9,
        views=3412,
    ),
    dict(
        title="Hosting Qwen on Colab as an OpenAI-style API",
        slug="qwen-colab-openai-api",
        category=C.llm,
        tags=["LLM", "vLLM"],
        excerpt=(
            "It works with vLLM and a tunnel, but read the terms first. Plus cheaper, stabler "
            "alternatives."
        ),
        content_md=QWEN_MD,
        status=Status.published,
        published_at=_d(2026, 11, 22),
        reading_minutes=6,
        views=0,
    ),
    dict(
        title="Trie vs fuzzy matching for OCR’d data",
        slug="trie-vs-fuzzy-ocr",
        category=C.backend,
        tags=["Backend", "OCR"],
        excerpt=(
            "Why the answer is both: exact match, candidate filtering, then fuzzy scoring with a "
            "human-review band."
        ),
        content_md=TRIE_MD,
        status=Status.published,
        published_at=_d(2026, 11, 18),
        reading_minutes=6,
        views=0,
    ),
    # Bản nháp lấy từ danh sách Studio, để màn Posts có đủ trạng thái.
    dict(
        title="DeepStream on Jetson: a field guide",
        slug="deepstream-jetson-guide",
        category=C.edge,
        tags=["Edge AI", "Jetson"],
        excerpt="",
        content_md=DRAFT_JETSON_MD,
        status=Status.draft,
    ),
    dict(
        title="Fine-tuning a small LM for CRM data entry",
        slug="slm-crm-data-entry",
        category=C.llm,
        tags=["LLM", "SLM"],
        excerpt="",
        content_md=DRAFT_SLM_MD,
        status=Status.draft,
    ),
]


def seed() -> int:
    created = 0
    with SessionLocal() as db:
        for item in SEED:
            if db.scalar(select(Post.id).where(Post.slug == item["slug"])):
                continue
            words, minutes = compute_stats(item["content_md"])
            post = Post(is_seed=True, is_public=True, word_count=words, **item)
            # Bài mẫu ngắn hơn thật: giữ số phút đọc như thiết kế thay vì tính lại.
            post.reading_minutes = item.get("reading_minutes", minutes)
            db.add(post)
            created += 1
        db.commit()
    return created


def remove() -> int:
    with SessionLocal() as db:
        result = db.execute(delete(Post).where(Post.is_seed.is_(True)))
        db.commit()
        return result.rowcount or 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("--remove", action="store_true", help="xoá toàn bộ bài mẫu")
    args = parser.parse_args()
    if args.remove:
        print(f"Removed {remove()} seed posts")
    else:
        print(f"Added {seed()} seed posts")
