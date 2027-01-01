#!/usr/bin/env python3
"""
ResumeCraft 简历 JSON 确定性校验、分页仿真、溢出检测与规范化脚本（零第三方依赖）。

严格对齐 ResumeCraft 源码参数：
- src/lib/pagination.ts: 24 列, width=710px, rowHeight=22px, margin=[10, 2], 单页 42 行 (272mm)
- src/lib/markdown.ts: 对齐后缀、8 种分割线、安全协议净化
- src/lib/storage.ts: 导入对象结构 { layout, themeColor, mode } 与 normalizeResumeItem
- src/styles/resume-content.css: 正文 3.8mm / H2 4mm / H1 7mm / ul 缩进 20px / overflow: hidden

用法示例：
  python validate_resume.py resume.json --target-pages 1
  python validate_resume.py resume.json --normalize --output resume-clean.json
  python validate_resume.py resume.json --preview --json
  python validate_resume.py --avatar-to-dataurl photo.jpg
"""

from __future__ import annotations

import argparse
import base64
import json
import math
import mimetypes
import re
import sys
from pathlib import Path
from typing import Any

# 确保 Windows 终端 UTF-8 输出不乱码
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

# ── ResumeCraft 几何常量（与 src/lib/pagination.ts 完全一致） ──
GRID_COLS = 24
GRID_WIDTH_PX = 710
GRID_ROW_HEIGHT_PX = 22
GRID_MARGIN_X = 10
GRID_MARGIN_Y = 2
ROW_UNIT_PX = GRID_ROW_HEIGHT_PX + GRID_MARGIN_Y  # 24px
COL_WIDTH_PX = (GRID_WIDTH_PX - GRID_MARGIN_X * (GRID_COLS - 1)) / GRID_COLS  # 20.0px

PX_PER_MM = 96.0 / 25.4
PAGE_CONTENT_HEIGHT_MM = 272.0
PAGE_CONTENT_HEIGHT_PX = PAGE_CONTENT_HEIGHT_MM * PX_PER_MM  # ≈ 1028.0315px
MAX_ROWS_PER_PAGE = math.floor((PAGE_CONTENT_HEIGHT_PX + GRID_MARGIN_Y) / ROW_UNIT_PX)  # 42
ITEM_MAX_NUMS = 300

FONT_P_PX = 3.8 * PX_PER_MM   # ≈ 14.36px
FONT_H2_PX = 4.0 * PX_PER_MM  # ≈ 15.12px
FONT_H1_PX = 7.0 * PX_PER_MM  # ≈ 26.46px
UL_INDENT_PX = 20.0

HEX_COLOR_RE = re.compile(r"^#[0-9a-fA-F]{3,8}$")
VALID_ALIGN_RE = re.compile(r"\[([-+])([SCE])\]", re.IGNORECASE)
SUSPECT_ALIGN_RE = re.compile(r"\[[-+][A-Za-z]{1,4}\]")
LINE_PATTERNS = [
    re.compile(r"^\*\*`-{3,}`\*\*$"),
    re.compile(r"^\*\*`\+{3,}`\*\*$"),
    re.compile(r"^\*\*-{3,}\*\*$"),
    re.compile(r"^\*\*\+{3,}\*\*$"),
    re.compile(r"^`-{3,}`$"),
    re.compile(r"^`\+{3,}`$"),
    re.compile(r"^-{3,}$"),
    re.compile(r"^\+{3,}$"),
]
IMAGE_ONLY_RE = re.compile(r"^!\[([^\]]*)\]\(([^)]+)\)$")
LINK_RE = re.compile(r"(?<!!)\[([^\]]+)\]\(([^)]+)\)")
IMAGE_INLINE_RE = re.compile(r"!\[([^\]]*)\]\(([^)]+)\)")
SAFE_LINK_SCHEME_RE = re.compile(r"^(?:https?://|mailto:|tel:|\./|/|#)", re.IGNORECASE)
DANGEROUS_SCHEME_RE = re.compile(r"^\s*(?:javascript|vbscript|data):", re.IGNORECASE)
SAFE_DATA_IMAGE_RE = re.compile(
    r"^data:image/(?:png|jpeg|jpg|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=\s]+$",
    re.IGNORECASE,
)


def cell_width_px(w: int) -> float:
    return w * COL_WIDTH_PX + (w - 1) * GRID_MARGIN_X  # 30 * w - 10


def is_line_syntax(cleaned: str) -> bool:
    s = cleaned.strip()
    return any(p.match(s) for p in LINE_PATTERNS)


def is_wide_char(ch: str) -> bool:
    cp = ord(ch)
    return (
        0x4E00 <= cp <= 0x9FFF
        or 0x3400 <= cp <= 0x4DBF
        or 0x3000 <= cp <= 0x303F
        or 0xFF00 <= cp <= 0xFFEF
        or 0x2000 <= cp <= 0x206F and ch in "—–…“”‘’"
    )


def estimate_text_px(text: str, font_px: float, bold: bool = False) -> float:
    """按 ResumeCraft 字体栈（Times New Roman + 苹方/微软雅黑）估算文本渲染像素宽。"""
    narrow = set("ilI1.,:;'!|/ -()[]")
    total = 0.0
    for ch in text:
        if is_wide_char(ch):
            total += 1.0 * font_px
        elif ch in narrow:
            total += 0.30 * font_px
        elif "A" <= ch <= "Z":
            total += 0.60 * font_px
        else:
            total += 0.46 * font_px
    return total * (1.03 if bold else 1.0)


def parse_cell_visual(value: str) -> dict[str, Any]:
    """解析单个单元格 Markdown，返回类型、纯显示文本与估算所需行数。"""
    cleaned = VALID_ALIGN_RE.sub("", value or "").strip()
    if not cleaned:
        return {"kind": "empty", "plain": "", "font_px": FONT_P_PX, "is_list": False, "is_h1": False}

    if is_line_syntax(cleaned):
        return {"kind": "line", "plain": cleaned, "font_px": FONT_P_PX, "is_list": False, "is_h1": False}

    img_match = IMAGE_ONLY_RE.match(cleaned)
    if img_match:
        return {
            "kind": "image",
            "plain": f"[图片:{img_match.group(1) or 'avatar'}]",
            "src": img_match.group(2).strip(),
            "font_px": FONT_P_PX,
            "is_list": False,
            "is_h1": False,
        }

    s = cleaned
    if s.startswith(">"):
        s = s[1:].lstrip()

    is_list = False
    is_h1 = False
    font_px = FONT_P_PX
    base_bold = False

    if re.match(r"^[-*+]\s+", s):
        is_list = True
        s = re.sub(r"^[-*+]\s+", "", s, count=1)

    if s.startswith("## "):
        font_px = FONT_H2_PX
        base_bold = True
        s = s[3:].lstrip()
    elif s.startswith("# "):
        font_px = FONT_H1_PX
        base_bold = True
        is_h1 = True
        s = s[2:].lstrip()

    # 将 [label](url) 替换为可见文案 label
    s = LINK_RE.sub(r"\1", s)
    s = IMAGE_INLINE_RE.sub(r"\1", s)

    # 按 **...** 分段精确累加粗体与普通字体宽度
    segments = re.split(r"(\*\*[^*]+\*\*)", s)
    px = 0.0
    plain_parts: list[str] = []
    for seg in segments:
        if not seg:
            continue
        is_seg_bold = base_bold
        inner = seg
        if seg.startswith("**") and seg.endswith("**") and len(seg) >= 4:
            is_seg_bold = True
            inner = seg[2:-2]
        # 去掉主题色高亮反引号（保留文字本身）
        inner = inner.replace("`", "")
        plain_parts.append(inner)
        px += estimate_text_px(inner, font_px, bold=is_seg_bold)

    return {
        "kind": "text",
        "plain": "".join(plain_parts).strip(),
        "font_px": font_px,
        "text_px": px,
        "is_list": is_list,
        "is_h1": is_h1,
    }


def split_layout_by_page(layout: list[dict[str, Any]]) -> list[list[dict[str, Any]]]:
    """完整复刻 src/lib/pagination.ts 的 splitLayoutByPage 算法。"""
    if not layout:
        return [[]]

    max_height = PAGE_CONTENT_HEIGHT_PX
    sorted_items = sorted(layout, key=lambda it: (it["y"], it["x"]))
    normal_items: list[dict[str, Any]] = []
    tall_items: list[dict[str, Any]] = []

    for item in sorted_items:
        height_px = item["h"] * ROW_UNIT_PX - GRID_MARGIN_Y
        if height_px > max_height:
            tall_items.append(item)
        else:
            normal_items.append(item)

    buckets: list[dict[str, Any]] = []

    if normal_items:
        current_items: list[dict[str, Any]] = []
        start_row = 0

        for item in normal_items:
            height_px = item["h"] * ROW_UNIT_PX - GRID_MARGIN_Y
            top_in_page = (item["y"] - start_row) * ROW_UNIT_PX

            if current_items and top_in_page + height_px > max_height:
                buckets.append({
                    "start_row": start_row,
                    "end_row": min(start_row + MAX_ROWS_PER_PAGE, item["y"]),
                    "items": current_items,
                })
                current_items = []
                start_row = item["y"]

            rel_item = dict(item)
            rel_item["y"] = item["y"] - start_row
            current_items.append(rel_item)

        if current_items:
            buckets.append({
                "start_row": start_row,
                "end_row": start_row + MAX_ROWS_PER_PAGE,
                "items": current_items,
            })

    for tall in tall_items:
        tall_start = tall["y"]
        tall_end = tall["y"] + tall["h"]
        if not buckets:
            buckets.append({
                "start_row": tall_start,
                "end_row": tall_start + MAX_ROWS_PER_PAGE,
                "items": [],
            })

        for bucket in buckets:
            overlap_start = max(tall_start, bucket["start_row"])
            overlap_end = min(tall_end, bucket["end_row"])
            if overlap_end > overlap_start:
                sliced = dict(tall)
                sliced["y"] = overlap_start - bucket["start_row"]
                sliced["h"] = overlap_end - overlap_start
                bucket["items"].append(sliced)

        cursor = buckets[-1]["end_row"]
        while tall_end > cursor:
            next_end = cursor + MAX_ROWS_PER_PAGE
            overlap_start = max(tall_start, cursor)
            overlap_end = min(tall_end, next_end)
            page_items: list[dict[str, Any]] = []
            if overlap_end > overlap_start:
                sliced = dict(tall)
                sliced["y"] = overlap_start - cursor
                sliced["h"] = overlap_end - overlap_start
                page_items.append(sliced)
            buckets.append({
                "start_row": cursor,
                "end_row": next_end,
                "items": page_items,
            })
            cursor = next_end

    return [b["items"] for b in buckets] if buckets else [[]]


def validate_resume_data(
    raw_data: Any,
    target_pages: int | None = None,
) -> dict[str, Any]:
    errors: list[str] = []
    warnings: list[str] = []

    theme_color = "#468CD4"
    mode = "normal"

    if isinstance(raw_data, list):
        items_raw = raw_data
        warnings.append(
            "顶层为纯数组（旧版格式），建议包装为 {\"layout\": [...], \"themeColor\": \"#468CD4\", \"mode\": \"normal\"} 以保留配色。"
        )
    elif isinstance(raw_data, dict) and isinstance(raw_data.get("layout"), list):
        items_raw = raw_data["layout"]
        tc = raw_data.get("themeColor")
        if tc is not None:
            if isinstance(tc, str) and HEX_COLOR_RE.match(tc):
                theme_color = tc
            else:
                errors.append(f"themeColor 格式无效：{tc!r}（应为 #RRGGBB 十六进制色值）")
        md = raw_data.get("mode")
        if md is not None:
            if md in ("normal", "markdown"):
                mode = md
            else:
                errors.append(f"mode 值无效：{md!r}（仅支持 'normal' 或 'markdown'）")
    else:
        return {
            "ok": False,
            "errors": ["JSON 顶层结构非法：必须是包含 layout 数组的对象，或模块数组"],
            "warnings": [],
            "stats": {},
        }

    if len(items_raw) == 0:
        errors.append("layout 为空：简历至少需要包含 1 个模块")
    elif len(items_raw) > ITEM_MAX_NUMS:
        errors.append(f"模块总数 {len(items_raw)} 超出上限（最多 {ITEM_MAX_NUMS} 个）")

    seen_ids: set[str] = set()
    valid_items: list[dict[str, Any]] = []

    for idx, raw in enumerate(items_raw):
        if not isinstance(raw, dict):
            errors.append(f"layout[{idx}] 不是对象")
            continue

        item_id = raw.get("i")
        if not isinstance(item_id, str) or not item_id.strip():
            errors.append(f"layout[{idx}] 缺少非空字符串 ID 字段 'i'")
            item_id = f"item_{idx}"
        elif item_id in seen_ids:
            errors.append(f"模块 ID 重复：'{item_id}'")
        seen_ids.add(item_id)

        coord_ok = True
        coords: dict[str, int] = {}
        for k in ("x", "y", "w", "h"):
            v = raw.get(k)
            if isinstance(v, bool) or not isinstance(v, int):
                errors.append(f"模块 '{item_id}' 字段 '{k}' 必须为整数，当前为 {v!r}")
                coord_ok = False
            else:
                coords[k] = v

        if coord_ok:
            x, y, w, h = coords["x"], coords["y"], coords["w"], coords["h"]
            if x < 0 or x >= GRID_COLS:
                errors.append(f"模块 '{item_id}' x={x} 越界（应满足 0 <= x < {GRID_COLS}）")
                coord_ok = False
            if y < 0:
                errors.append(f"模块 '{item_id}' y={y} 不能为负数")
                coord_ok = False
            if w < 1 or x + w > GRID_COLS:
                errors.append(f"模块 '{item_id}' 宽度越界：x={x}, w={w}（x+w={x+w} > {GRID_COLS}）")
                coord_ok = False
            if h < 1:
                errors.append(f"模块 '{item_id}' 高度 h={h} 必须 >= 1")
                coord_ok = False

        value = raw.get("value")
        if not isinstance(value, str):
            errors.append(f"模块 '{item_id}' 字段 'value' 必须为字符串")
            value = ""

        # 语法与安全检查
        if "\n" in value or "\r" in value:
            errors.append(
                f"模块 '{item_id}' 的 value 包含换行符（ResumeCraft 单个网格应为单行输入，多条内容请拆分为多个相邻模块）"
            )

        if "```" in value:
            errors.append(f"模块 '{item_id}' 包含代码块围栏 ```，简历单元格不支持多行代码块")

        if re.match(r"^\s*\|.+\|\s*$", value):
            errors.append(f"模块 '{item_id}' 包含 Markdown 表格语法，请使用 24 列网格分列排布")

        # 检查疑似拼错的对齐标记
        for m in SUSPECT_ALIGN_RE.finditer(value):
            tok = m.group(0)
            if not VALID_ALIGN_RE.fullmatch(tok):
                errors.append(
                    f"模块 '{item_id}' 包含无效对齐标记 {tok}（仅支持 [-S/-C/-E] 与 [+S/+C/+E]）"
                )

        # 检查链接安全性
        for lm in LINK_RE.finditer(value):
            url = lm.group(2).strip()
            if DANGEROUS_SCHEME_RE.match(url):
                errors.append(f"模块 '{item_id}' 链接使用了不安全协议：{url}")
            elif not SAFE_LINK_SCHEME_RE.match(url):
                warnings.append(f"模块 '{item_id}' 链接缺少协议前缀：{url}（建议补全 https://）")

        # 检查图片路径安全性
        for im in IMAGE_INLINE_RE.finditer(value):
            src = im.group(2).strip()
            if src.lower().startswith("data:"):
                if not SAFE_DATA_IMAGE_RE.match(src):
                    errors.append(f"模块 '{item_id}' 图片 DataURL 格式非法或类型不受支持")
            elif DANGEROUS_SCHEME_RE.match(src):
                errors.append(f"模块 '{item_id}' 图片使用了不安全协议：{src}")

        # origin 字段如存在则仅校验无脚本标签
        origin = raw.get("origin")
        if origin is not None:
            if not isinstance(origin, str):
                errors.append(f"模块 '{item_id}' 字段 'origin' 必须为字符串或省略")
            elif "<script" in origin.lower() or "onerror=" in origin.lower():
                errors.append(f"模块 '{item_id}' 的 origin 包含不安全 HTML")

        if coord_ok:
            visual = parse_cell_visual(value)
            valid_items.append({
                "i": item_id,
                "x": coords["x"],
                "y": coords["y"],
                "w": coords["w"],
                "h": coords["h"],
                "value": value,
                "_visual": visual,
            })

            # 文字溢出与高度合理性检查
            if visual["kind"] == "text":
                avail_w = cell_width_px(coords["w"]) - (UL_INDENT_PX if visual["is_list"] else 0.0)
                avail_w = max(avail_w, 12.0)
                eff_line_w = avail_w * 0.99

                if visual["is_h1"]:
                    if coords["h"] < 2:
                        warnings.append(
                            f"模块 '{item_id}' 使用一级标题（7mm 字号）但 h=1，可能上下裁切，建议设为 h>=2"
                        )
                    est_lines = max(1.0, visual["text_px"] / eff_line_w) * 1.38
                else:
                    est_lines = visual["text_px"] / eff_line_w

                snippet = visual["plain"][:28] + ("…" if len(visual["plain"]) > 28 else "")
                if est_lines > coords["h"] + 0.12:
                    suggested_h = math.ceil(est_lines + 0.05)
                    errors.append(
                        f"模块 '{item_id}' (x={coords['x']},y={coords['y']},w={coords['w']},h={coords['h']}) "
                        f"文字预计需 {est_lines:.2f} 行，超出高度 h={coords['h']} 会被裁切！建议改为 h={suggested_h} 或精简文案：「{snippet}」"
                    )
                elif est_lines > coords["h"] - 0.02:
                    warnings.append(
                        f"模块 '{item_id}' (w={coords['w']},h={coords['h']}) 接近行宽上限（约 {est_lines:.2f}/{coords['h']} 行），"
                        f"跨系统字体下存在轻度截断风险，建议精简 2~4 字或加高 1 行：「{snippet}」"
                    )

    # ── 矩形碰撞检测 ──
    n = len(valid_items)
    collisions: list[tuple[dict[str, Any], dict[str, Any]]] = []
    for i in range(n):
        a = valid_items[i]
        for j in range(i + 1, n):
            b = valid_items[j]
            if (
                a["x"] < b["x"] + b["w"]
                and a["x"] + a["w"] > b["x"]
                and a["y"] < b["y"] + b["h"]
                and a["y"] + a["h"] > b["y"]
            ):
                collisions.append((a, b))
                errors.append(
                    f"模块重叠碰撞：'{a['i']}' ({a['x']},{a['y']},{a['w']}×{a['h']}) "
                    f"与 '{b['i']}' ({b['x']},{b['y']},{b['w']}×{b['h']})"
                )

    # ── A4 分页仿真 ──
    pages = split_layout_by_page(valid_items)
    page_stats: list[dict[str, Any]] = []
    for p_idx, p_items in enumerate(pages, start=1):
        used_rows = max((it["y"] + it["h"] for it in p_items), default=0)
        fill_pct = round(used_rows / MAX_ROWS_PER_PAGE * 100, 1)
        page_stats.append({
            "page": p_idx,
            "items": len(p_items),
            "used_rows": used_rows,
            "max_rows": MAX_ROWS_PER_PAGE,
            "fill_percent": fill_pct,
        })

    page_count = len(pages)
    total_rows = max((it["y"] + it["h"] for it in valid_items), default=0)

    if target_pages is not None and page_count > target_pages:
        overflow_rows = total_rows - target_pages * MAX_ROWS_PER_PAGE
        first_overflow = pages[target_pages][0]["i"] if len(pages) > target_pages and pages[target_pages] else ""
        errors.append(
            f"实际分页为 {page_count} 页，超出目标 {target_pages} 页"
            + (f"（总行高 {total_rows} 行，超出约 {max(1, overflow_rows)} 行，首个跨页模块 '{first_overflow}'）" if first_overflow else "")
        )
    elif page_count >= 2 and page_stats[-1]["used_rows"] <= 6:
        warnings.append(
            f"末页（第 {page_count} 页）仅占用 {page_stats[-1]['used_rows']}/{MAX_ROWS_PER_PAGE} 行（孤儿页），"
            f"强烈建议精简内容或微调行高，压缩至 {page_count - 1} 页。"
        )
    elif page_count == 1 and page_stats[0]["used_rows"] < 28 and len(valid_items) > 0:
        warnings.append(
            f"当前单页仅占用 {page_stats[0]['used_rows']}/{MAX_ROWS_PER_PAGE} 行（{page_stats[0]['fill_percent']}%），"
            f"版面底部留白偏多，建议补充项目量化细节、技术栈深度或个人成果。"
        )

    return {
        "ok": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "stats": {
            "item_count": len(valid_items),
            "collision_count": len(collisions),
            "total_rows": total_rows,
            "page_count": page_count,
            "theme_color": theme_color,
            "mode": mode,
            "pages": page_stats,
        },
        "_valid_items": valid_items,
        "_pages": pages,
    }


def normalize_resume_data(raw_data: Any) -> dict[str, Any]:
    """生成最规范的 ResumeCraft 导入 JSON（origin 留空交由官方导入器同步生成，杜绝双模式不一致）。"""
    theme_color = "#468CD4"
    mode = "normal"
    if isinstance(raw_data, list):
        items_raw = raw_data
    elif isinstance(raw_data, dict) and isinstance(raw_data.get("layout"), list):
        items_raw = raw_data["layout"]
        tc = raw_data.get("themeColor")
        if isinstance(tc, str) and HEX_COLOR_RE.match(tc):
            theme_color = tc
        if raw_data.get("mode") in ("normal", "markdown"):
            mode = raw_data["mode"]
    else:
        raise ValueError("无法规范化：输入不是合法的 ResumeCraft JSON 结构")

    cleaned_items: list[dict[str, Any]] = []
    for raw in items_raw:
        if not isinstance(raw, dict):
            continue
        x = max(0, min(GRID_COLS - 1, int(raw.get("x", 0))))
        y = max(0, int(raw.get("y", 0)))
        w = max(1, min(GRID_COLS - x, int(raw.get("w", GRID_COLS))))
        h = max(1, int(raw.get("h", 1)))
        val = str(raw.get("value", "")).replace("\r", " ").replace("\n", " ")
        cleaned_items.append({
            "x": x,
            "y": y,
            "w": w,
            "h": h,
            "moved": False,
            "static": False,
            "value": val,
            "origin": "",
        })

    cleaned_items.sort(key=lambda it: (it["y"], it["x"]))
    normalized_layout = [
        {"i": f"item_{idx}", **item}
        for idx, item in enumerate(cleaned_items)
    ]

    return {
        "layout": normalized_layout,
        "themeColor": theme_color,
        "mode": mode,
    }


def render_ascii_preview(pages: list[list[dict[str, Any]]]) -> str:
    lines: list[str] = []
    for p_idx, p_items in enumerate(pages, start=1):
        used = max((it["y"] + it["h"] for it in p_items), default=0)
        lines.append(f"=== 第 {p_idx} 页（占用 {used}/{MAX_ROWS_PER_PAGE} 行） ===")
        for it in sorted(p_items, key=lambda x: (x["y"], x["x"])):
            vis = it.get("_visual") or parse_cell_visual(it.get("value", ""))
            plain = vis["plain"] or "(空)"
            if len(plain) > 46:
                plain = plain[:45] + "…"
            lines.append(
                f"  y={it['y']:02d}..{it['y']+it['h']-1:02d} | x={it['x']:02d}..{it['x']+it['w']:02d} "
                f"({it['w']:02d}x{it['h']}) | {it['i']:<8} | {plain}"
            )
    return "\n".join(lines)


def avatar_to_dataurl(image_path: Path) -> str:
    if not image_path.is_file():
        raise FileNotFoundError(f"找不到图片文件：{image_path}")
    mime, _ = mimetypes.guess_type(str(image_path))
    if mime not in ("image/png", "image/jpeg", "image/webp", "image/svg+xml", "image/gif"):
        raise ValueError(f"不支持的图片类型：{mime or image_path.suffix}（仅支持 PNG/JPG/WebP/SVG）")

    raw_bytes = image_path.read_bytes()
    # 如环境安装了 Pillow 且图片较大，自动等比压缩至 480px，控制 localStorage 体积
    if mime != "image/svg+xml" and len(raw_bytes) > 60 * 1024:
        try:
            from io import BytesIO
            from PIL import Image  # type: ignore

            with Image.open(BytesIO(raw_bytes)) as img:
                img.thumbnail((480, 480))
                buf = BytesIO()
                if img.mode in ("RGBA", "LA", "P"):
                    bg = Image.new("RGB", img.size, (255, 255, 255))
                    rgba = img.convert("RGBA")
                    bg.paste(rgba, mask=rgba.split()[-1])
                    bg.save(buf, format="JPEG", quality=86)
                else:
                    img.convert("RGB").save(buf, format="JPEG", quality=86)
                raw_bytes = buf.getvalue()
                mime = "image/jpeg"
        except Exception:
            if len(raw_bytes) > 200 * 1024:
                print(
                    f"[警告] 图片体积较大（{len(raw_bytes)//1024}KB），且未安装 Pillow 压缩，导入浏览器后可能占较多 localStorage 空间。",
                    file=sys.stderr,
                )

    b64 = base64.b64encode(raw_bytes).decode("ascii")
    return f"data:{mime};base64,{b64}"


def main() -> int:
    parser = argparse.ArgumentParser(description="ResumeCraft 简历 JSON 校验与分页仿真工具")
    parser.add_argument("input", nargs="?", help="ResumeCraft JSON 文件路径")
    parser.add_argument("--target-pages", type=int, default=None, help="期望总页数（如 1 或 2）")
    parser.add_argument("--strict", action="store_true", help="将警告（warnings）也视为失败退出")
    parser.add_argument("--normalize", action="store_true", help="规范化为标准对象结构并重新编号")
    parser.add_argument("--output", type=str, default=None, help="搭配 --normalize 输出到目标文件路径")
    parser.add_argument("--in-place", action="store_true", help="搭配 --normalize 原地覆写输入文件")
    parser.add_argument("--preview", action="store_true", help="输出各页坐标与模块摘要预览")
    parser.add_argument("--json", action="store_true", help="以 JSON 格式输出结果报告")
    parser.add_argument("--avatar-to-dataurl", type=str, default=None, help="将本地证件照编码为 Base64 DataURL")
    args = parser.parse_args()

    if args.avatar_to_dataurl:
        try:
            url = avatar_to_dataurl(Path(args.avatar_to_dataurl))
            print(url)
            return 0
        except Exception as exc:
            print(f"[错误] {exc}", file=sys.stderr)
            return 2

    if not args.input:
        parser.print_help()
        return 2

    in_path = Path(args.input)
    if not in_path.is_file():
        print(f"[错误] 文件不存在：{in_path}", file=sys.stderr)
        return 2

    try:
        raw_data = json.loads(in_path.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"[错误] JSON 解析失败：{exc}", file=sys.stderr)
        return 2

    if args.normalize:
        normalized = normalize_resume_data(raw_data)
        out_path = Path(args.output) if args.output else (in_path if args.in_place else None)
        if out_path:
            out_path.write_text(json.dumps(normalized, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        raw_data = normalized

    report = validate_resume_data(raw_data, target_pages=args.target_pages)
    pages = report.pop("_pages", [])
    report.pop("_valid_items", None)

    passed = report["ok"] and (not args.strict or len(report["warnings"]) == 0)

    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        st = report["stats"]
        status_label = "通过" if passed else "未通过"
        print(f"=== ResumeCraft 简历质检结果：{status_label} ===")
        if st:
            print(
                f"模块数：{st['item_count']} | 重叠数：{st['collision_count']} | "
                f"总页数：{st['page_count']} | 总行高：{st['total_rows']} | 主题色：{st['theme_color']}"
            )
            for p in st.get("pages", []):
                print(f"  - 第 {p['page']} 页：{p['used_rows']}/{p['max_rows']} 行（填充率 {p['fill_percent']}%，{p['items']} 个模块）")

        if report["errors"]:
            print("\n[错误 - 必须修复]")
            for err in report["errors"]:
                print(f"  ✗ {err}")

        if report["warnings"]:
            print("\n[建议 - 强烈推荐优化]")
            for warn in report["warnings"]:
                print(f"  ! {warn}")

        if args.preview and pages:
            print("\n" + render_ascii_preview(pages))

    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
