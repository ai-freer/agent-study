"""Synthetic tests work without a local vault or the private raw corpus."""
import unittest
import sync_study_to_wiki as sync


class RetrievalTest(unittest.TestCase):
    def render(self, fields=None, hints=None, folder="02-knowledge", body=""):
        src = "study/articles/demo.md"
        dst = folder + "/demo.md"
        meta = {"id": "Example-42", "title_zh": "示例主题", "title_en": "Example, with context"}
        meta.update(fields or {})
        text = sync.build_frontmatter(src, dst, meta, body, {}, {dst: hints or {}})
        return sync.parse_frontmatter(text)[0]

    def test_new_note_and_repeat(self):
        body = "# 示例\n## 1. 导读\n\n第一句话给出了完整的示例背景。第二句内容。"
        meta = self.render(body=body)
        self.assertEqual(meta, self.render(body=body))
        self.assertEqual(meta["aliases"], ["Example-42", "Example, with context"])
        self.assertEqual(meta["summary"], "第一句话给出了完整的示例背景。")
        self.assertTrue(meta["use_when"])

    def test_source_and_optional_hints(self):
        hints = dict(aliases=["查找示例"], summary="编辑摘要", use_when=["复核时查询"])
        meta = self.render({"summary": "源材料摘要"}, hints)
        self.assertEqual(meta["summary"], "源材料摘要")
        self.assertEqual(meta["aliases"][0], "查找示例")
        self.assertEqual(meta["use_when"], ["复核时查询"])
        self.assertNotIn("summary", self.render(folder="03-index"))

    def test_notes_not_extracted(self):
        body = "<!-- openclaw:human:start -->\n人工笔记不会自动进入检索字段。\n<!-- openclaw:human:end -->"
        self.assertNotIn("人工笔记", self.render(body=body)["summary"])
        self.assertTrue(sync.retrieval_fields("专题", {}, "", {}))

    def test_folded_summary_and_quoted_text(self):
        source, _ = sync.parse_frontmatter('---\nsummary: >\n  第一行\n  第二行\n---\n')
        self.assertEqual(self.render(source, {"summary": "备用"})["summary"], "第一行 第二行")
        self.assertEqual(self.render({"summary": '包含 "引号"'})["summary"], '包含 "引号"')


if __name__ == "__main__":
    unittest.main()
