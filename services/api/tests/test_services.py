from app.services import compute_stats, slugify


def test_slugify_basic():
    assert slugify("Hello, World!") == "hello-world"


def test_slugify_vietnamese():
    assert slugify("Trích xuất bảng đấu thầu bằng LLM") == "trich-xuat-bang-dau-thau-bang-llm"


def test_slugify_fallback_when_empty():
    assert slugify("!!!") == "post"


def test_slugify_truncates():
    assert len(slugify("a " * 100)) <= 80


def test_reading_time_rounds_up():
    assert compute_stats("") == (0, 0)
    assert compute_stats("word " * 200) == (200, 1)
    assert compute_stats("word " * 201) == (201, 2)
    assert compute_stats("word " * 400) == (400, 2)
