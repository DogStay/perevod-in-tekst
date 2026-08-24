#!/usr/bin/env python3
"""Генератор .layout файлов DayZ Military UI из координат docs/SPEC.md.

Спека задаёт координаты в пикселях базы 1920x1080, поэтому все виджеты
пишутся с hexactpos/vexactpos/hexactsize/vexactsize = 1 (пиксельный режим).
Повторяющиеся элементы (сетки ячеек, слоты, шкалы, кнопки) разворачиваются
здесь, чтобы координаты в .layout нельзя было рассинхронизировать с SPEC.md.

Запуск:  python tools/generate_layouts.py [--check]
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "gui" / "layouts"

# --- токены SPEC.md -------------------------------------------------------

COLORS = {
    "screen": "#14171A",
    "panel": "#1E2328",
    "border": "#5A6650",
    "header": "#3E4A32",
    "accent": "#C8A24A",
    "text": "#D8DCD4",
    "text_dim": "#8D9A80",
    "critical": "#A33B2A",
    "cell": "#181C1F",
    "cell_border": "#39422F",
    "bar_empty": "#252A25",
    "press": "#2C351F",
    "white": "#FFFFFF",
}

CELL = 64          # ячейка инвентаря
CELL_GAP = 4
SLOT = 72          # слот снаряжения
HEADER_H = 40      # плашка заголовка панели


def rgba(token: str, alpha: float = 1.0) -> str:
    """#RRGGBB -> 'r g b a' в формате DayZ (0..1)."""
    value = COLORS.get(token, token).lstrip("#")
    red = int(value[0:2], 16) / 255.0
    green = int(value[2:4], 16) / 255.0
    blue = int(value[4:6], 16) / 255.0
    return f"{red:.3f} {green:.3f} {blue:.3f} {alpha:.2f}"


class Layout:
    """Плоский писатель дерева виджетов с ручным контролем отступов."""

    def __init__(self) -> None:
        self.lines: list[str] = []
        self.depth = 0
        self.names: set[str] = set()

    def _write(self, text: str) -> None:
        self.lines.append("    " * self.depth + text)

    def open(self, widget_class: str, name: str, **props: object) -> None:
        if name in self.names:
            raise ValueError(f"дубликат widget ID: {name}")
        self.names.add(name)
        self._write(f"{widget_class} {name}")
        self._write("{")
        self.depth += 1
        for key, value in props.items():
            self.prop(key, value)

    def close(self) -> None:
        self.depth -= 1
        self._write("}")

    def children_open(self) -> None:
        self._write("{")
        self.depth += 1

    def children_close(self) -> None:
        self.depth -= 1
        self._write("}")

    def prop(self, key: str, value: object) -> None:
        key = key.replace("__", " ")
        if isinstance(value, bool):
            value = 1 if value else 0
        self._write(f"{key} {value};")

    def box(
        self,
        widget_class: str,
        name: str,
        x: float,
        y: float,
        w: float,
        h: float,
        **props: object,
    ) -> None:
        self.open(
            widget_class,
            name,
            position=f"{x} {y}",
            size=f"{w} {h}",
            hexactpos=1,
            vexactpos=1,
            hexactsize=1,
            vexactsize=1,
            **props,
        )

    def leaf(self, widget_class: str, name: str, x, y, w, h, **props: object) -> None:
        self.box(widget_class, name, x, y, w, h, **props)
        self.close()

    def render(self) -> str:
        if self.depth != 0:
            raise ValueError("несбалансированные скобки в генераторе")
        return "\n".join(self.lines) + "\n"


def text_props(size: int, color: str, align: int = 0) -> dict[str, object]:
    """Фиксированный размер текста — требование knowledge/03_LAYOUT_UI_RU.md."""
    return {
        '"exact text"': 1,
        '"exact text size"': size,
        "color": rgba(color),
        "text__halign": align,  # 0 left, 1 center, 2 right
        "ignorepointer": 1,
    }


def panel_frame(layout: Layout, name: str, x, y, w, h, title: str | None = None) -> None:
    """Панель с рамкой 1 px и плашкой заголовка. Оставляет узел открытым."""
    layout.box("PanelWidgetClass", name, x, y, w, h, color=rgba("panel"))
    layout.children_open()
    layout.leaf("PanelWidgetClass", name + "_BorderTop", 0, 0, w, 1,
                color=rgba("border"), ignorepointer=1)
    layout.leaf("PanelWidgetClass", name + "_BorderBottom", 0, h - 1, w, 1,
                color=rgba("border"), ignorepointer=1)
    layout.leaf("PanelWidgetClass", name + "_BorderLeft", 0, 0, 1, h,
                color=rgba("border"), ignorepointer=1)
    layout.leaf("PanelWidgetClass", name + "_BorderRight", w - 1, 0, 1, h,
                color=rgba("border"), ignorepointer=1)
    if title is not None:
        layout.leaf("PanelWidgetClass", name + "_HeaderPlate", 1, 1, w - 2, HEADER_H,
                    color=rgba("header"), ignorepointer=1)
        layout.leaf("TextWidgetClass", name + "_HeaderText", 15, 1, w - 30, HEADER_H,
                    text=f'"{title}"', text__valign=1, **text_props(17, "accent"))


def cell_grid(layout: Layout, prefix: str, x, y, cols: int, rows: int) -> None:
    """Сетка ячеек 64x64 с gap 4 (SPEC: сетка инвентаря)."""
    for row in range(rows):
        for col in range(cols):
            index = row * cols + col
            cell_x = x + col * (CELL + CELL_GAP)
            cell_y = y + row * (CELL + CELL_GAP)
            name = f"{prefix}_Cell{index:02d}"
            layout.box("PanelWidgetClass", name, cell_x, cell_y, CELL, CELL,
                       color=rgba("cell"))
            layout.children_open()
            layout.leaf("PanelWidgetClass", name + "_Frame", 0, 0, CELL, CELL,
                        color=rgba("cell_border", 0.0), ignorepointer=1)
            layout.leaf("ImageWidgetClass", name + "_Icon", 4, 4, CELL - 8, CELL - 8,
                        color=rgba("text"), ignorepointer=1)
            layout.leaf("PanelWidgetClass", name + "_Occupied", 0, 0, 4, CELL,
                        color=rgba("accent"), ignorepointer=1, show=0)
            layout.children_close()
            layout.close()


def equipment_slot(layout: Layout, name: str, x, y, caption: str) -> None:
    """Слот снаряжения 72x72 + подпись Oswald."""
    layout.box("PanelWidgetClass", name, x, y, SLOT, SLOT, color=rgba("cell"))
    layout.children_open()
    layout.leaf("PanelWidgetClass", name + "_Frame", 0, 0, SLOT, SLOT,
                color=rgba("cell_border"), ignorepointer=1)
    layout.leaf("PanelWidgetClass", name + "_Inner", 1, 1, SLOT - 2, SLOT - 2,
                color=rgba("cell"), ignorepointer=1)
    layout.leaf("ImageWidgetClass", name + "_Icon", 8, 8, SLOT - 16, SLOT - 16,
                color=rgba("text_dim"), ignorepointer=1)
    layout.leaf("PanelWidgetClass", name + "_Occupied", 0, 0, 4, SLOT,
                color=rgba("accent"), ignorepointer=1, show=0)
    layout.leaf("TextWidgetClass", name + "_Caption", -4, SLOT + 2, SLOT + 8, 16,
                text=f'"{caption}"', **text_props(12, "text_dim", align=1))
    layout.children_close()
    layout.close()


def segment_bar(layout: Layout, prefix: str, x, y, segments: int,
                seg_w: int, seg_h: int, gap: int) -> None:
    """Сегментная шкала показателя (SPEC: 10 сегментов 13x13, gap 3)."""
    for index in range(segments):
        layout.leaf(
            "PanelWidgetClass",
            f"{prefix}_Seg{index:02d}",
            x + index * (seg_w + gap), y, seg_w, seg_h,
            color=rgba("bar_empty"), ignorepointer=1,
        )


# --- экран 1: инвентарь ---------------------------------------------------

CARGO_SECTIONS = [
    ("Backpack", "РЮКЗАК", 3),
    ("Vest", "ЖИЛЕТ", 2),
    ("Jacket", "КУРТКА", 2),
    ("Pants", "ШТАНЫ", 1),
]

EQUIPMENT_SLOTS = [
    (228, "ШЛЕМ", "Helmet", "МАСКА", "Mask"),
    (312, "ГАРНИТУРА", "Headset", "ОЧКИ", "Glasses"),
    (396, "КУРТКА", "Jacket", "ЖИЛЕТ", "Vest"),
    (480, "РЮКЗАК", "Backpack", "КОБУРА", "Holster"),
    (564, "ПОЯС", "Belt", "ПЕРЧАТКИ", "Gloves"),
    (648, "ШТАНЫ", "Pants", "ОБУВЬ", "Boots"),
]

ZONE_BRACKETS = [(212, "ГОЛОВА", "Head"), (380, "ТОРС", "Torso"), (548, "НОГИ", "Legs")]

ATTACHMENT_ROWS = [("Optics", "ПРИЦЕЛ"), ("Suppressor", "ГЛУШИТЕЛЬ"), ("Magazine", "МАГАЗИН")]


def build_inventory() -> str:
    layout = Layout()
    layout.box("PanelWidgetClass", "DZMU_InventoryRoot", 0, 0, 1920, 1080,
               color=rgba("screen", 0.94))
    layout.children_open()

    # w_panel_ground — земля / контейнер / труп
    panel_frame(layout, "w_panel_ground", 60, 90, 460, 900, "ЗЕМЛЯ")
    layout.leaf("TextWidgetClass", "w_panel_ground_Source", 15, 46, 430, 20,
                text='"КОНТЕЙНЕР · ТРУП"', **text_props(13, "text_dim"))
    cell_grid(layout, "w_panel_ground", 16, 78, cols=6, rows=11)
    layout.children_close()
    layout.close()

    # w_panel_cargo — снаряжение
    panel_frame(layout, "w_panel_cargo", 560, 90, 620, 900, "СНАРЯЖЕНИЕ")
    cursor_y = HEADER_H + 16
    for key, title, rows in CARGO_SECTIONS:
        prefix = "w_cargo_" + key
        layout.leaf("TextWidgetClass", prefix + "_Title", 16, cursor_y, 380, 22,
                    text=f'"{title}"', **text_props(15, "text"))
        layout.leaf("TextWidgetClass", prefix + "_Count", 220, cursor_y, 384, 22,
                    text='"0 / 0"', **text_props(15, "text_dim", align=2))
        layout.leaf("PanelWidgetClass", prefix + "_FillTrack", 16, cursor_y + 28, 588, 4,
                    color=rgba("bar_empty"), ignorepointer=1)
        layout.leaf("PanelWidgetClass", prefix + "_FillValue", 16, cursor_y + 28, 0, 4,
                    color=rgba("accent"), ignorepointer=1)
        cell_grid(layout, prefix, 16, cursor_y + 40, cols=8, rows=rows)
        cursor_y += 40 + rows * (CELL + CELL_GAP) - CELL_GAP + 24
    layout.children_close()
    layout.close()

    # w_preview_player — 3D-превью персонажа
    panel_frame(layout, "w_preview_player", 1200, 90, 700, 880, "ПЕРСОНАЖ")
    layout.leaf("ItemPreviewWidgetClass", "w_preview_player_Model", 290, 110, 120, 550,
                ignorepointer=1)
    layout.children_close()
    layout.close()

    # вес — правый край -14, y 102
    layout.leaf("TextWidgetClass", "w_txt_weight", 1400, 102, 486, 24,
                text='"ВЕС 24.6 / 40.0 КГ"', **text_props(15, "accent", align=2))

    # скобки зон тела на x = 1214
    for y, caption, key in ZONE_BRACKETS:
        layout.leaf("PanelWidgetClass", f"w_zone_{key}_Line", 1214, y, 2, 156,
                    color=rgba("border"), ignorepointer=1)
        layout.leaf("TextWidgetClass", f"w_zone_{key}_Caption", 1108, y + 62, 100, 18,
                    text=f'"{caption}"', **text_props(12, "text_dim", align=2))

    # слоты снаряжения — две колонки x 1360 / 1660, шаг 84
    for y, left_caption, left_key, right_caption, right_key in EQUIPMENT_SLOTS:
        equipment_slot(layout, "w_slot_" + left_key, 1360, y, left_caption)
        equipment_slot(layout, "w_slot_" + right_key, 1660, y, right_caption)
        # выноска 1 px от слота к модели
        layout.leaf("PanelWidgetClass", f"w_slot_{left_key}_Leader", 1216, y + SLOT // 2,
                    144, 1, color=rgba("border"), ignorepointer=1)

    # w_preview_hands — предмет в руках
    panel_frame(layout, "w_preview_hands", 1230, 790, 640, 165, None)
    layout.leaf("ItemPreviewWidgetClass", "w_preview_hands_Model", 12, 12, 380, 141,
                ignorepointer=1)
    layout.leaf("TextWidgetClass", "w_preview_hands_Name", 404, 14, 224, 22,
                text='"—"', **text_props(17, "accent"))
    layout.leaf("TextWidgetClass", "w_preview_hands_Ammo", 404, 40, 224, 20,
                text='"0 / 0 · ОДИНОЧНЫЙ"', **text_props(15, "text"))
    layout.leaf("PanelWidgetClass", "w_preview_hands_HealthTrack", 404, 66, 224, 4,
                color=rgba("bar_empty"), ignorepointer=1)
    layout.leaf("PanelWidgetClass", "w_preview_hands_HealthValue", 404, 66, 0, 4,
                color=rgba("accent"), ignorepointer=1)
    for index, (key, caption) in enumerate(ATTACHMENT_ROWS):
        row_y = 82 + index * 24
        layout.leaf("TextWidgetClass", f"w_preview_hands_{key}", 404, row_y, 224, 20,
                    text=f'"{caption} —"', **text_props(13, "text_dim"))
    layout.children_close()
    layout.close()

    layout.leaf("TextWidgetClass", "w_txt_hint", 0, 1042, 1920, 20,
                text='"TAB ЗАКРЫТЬ · ПКМ ДЕЙСТВИЯ · ЛКМ ПЕРЕТАЩИТЬ"',
                **text_props(13, "text_dim", align=1))

    layout.children_close()
    layout.close()
    return layout.render()


# --- экран 2: HUD ---------------------------------------------------------

VITALS = [
    ("Health", "СЕРДЦЕ", False),
    ("Blood", "КРОВЬ", True),
    ("Hunger", "ГОЛОД", False),
    ("Thirst", "ЖАЖДА", False),
    ("Temperature", "ТЕМПЕРАТУРА", False),
]

COMPASS_POINTS = ["З", "СЗ", "С", "СВ", "В", "ЮВ", "Ю"]


def build_hud() -> str:
    layout = Layout()
    layout.box("PanelWidgetClass", "DZMU_HudRoot", 0, 0, 1920, 1080,
               color=rgba("screen", 0.0), ignorepointer=1)
    layout.children_open()

    # w_hud_compass 600 40 720 44
    layout.box("PanelWidgetClass", "w_hud_compass", 600, 40, 720, 44,
               color=rgba("panel", 0.65), ignorepointer=1)
    layout.children_open()
    tick_index = 0
    tick_x = 10
    while tick_x < 710:
        height = 16 if tick_index % 3 == 0 else 9
        layout.leaf("PanelWidgetClass", f"w_hud_compass_Tick{tick_index:02d}",
                    tick_x, 44 - height - 4, 1, height,
                    color=rgba("text_dim"), ignorepointer=1)
        tick_index += 1
        tick_x += 20
    for index, point in enumerate(COMPASS_POINTS):
        layout.leaf("TextWidgetClass", f"w_hud_compass_Point{index}",
                    index * 120 - 20, 4, 160, 22,
                    text=f'"{point}"', **text_props(17, "text", align=1))
    layout.leaf("PanelWidgetClass", "w_hud_compass_PointerLine", 359, 4, 2, 36,
                color=rgba("accent"), ignorepointer=1)
    layout.leaf("ImageWidgetClass", "w_hud_compass_PointerArrow", 350, 0, 20, 10,
                color=rgba("accent"), ignorepointer=1)
    layout.children_close()
    layout.close()

    # w_hud_vitals 60 880 320 160 — без фона и рамки
    layout.box("PanelWidgetClass", "w_hud_vitals", 60, 880, 320, 160,
               color=rgba("screen", 0.0), ignorepointer=1)
    layout.children_open()
    for index, (key, caption, critical) in enumerate(VITALS):
        row_y = index * 32
        prefix = "w_vital_" + key
        layout.leaf("ImageWidgetClass", prefix + "_Icon", 0, row_y, 24, 24,
                    color=rgba("critical" if critical else "text_dim"), ignorepointer=1)
        segment_bar(layout, prefix, 34, row_y + 6, segments=10,
                    seg_w=13, seg_h=13, gap=3)
        layout.leaf("TextWidgetClass", prefix + "_Caption", 200, row_y + 4, 118, 18,
                    text=f'"{caption}"', **text_props(12, "text_dim", align=2))
    layout.children_close()
    layout.close()

    # w_hud_quickbar 610 1000, 10 ячеек 64 gap 6
    layout.box("PanelWidgetClass", "w_hud_quickbar", 610, 1000, 10 * 64 + 9 * 6, 64,
               color=rgba("screen", 0.0), ignorepointer=1)
    layout.children_open()
    for index in range(10):
        name = f"w_hud_quickbar_Slot{index}"
        slot_x = index * 70
        layout.box("PanelWidgetClass", name, slot_x, 0, 64, 64, color=rgba("panel", 0.65))
        layout.children_open()
        layout.leaf("PanelWidgetClass", name + "_Frame", 0, 0, 64, 64,
                    color=rgba("cell_border"), ignorepointer=1)
        layout.leaf("PanelWidgetClass", name + "_Inner", 1, 1, 62, 62,
                    color=rgba("panel", 0.65), ignorepointer=1)
        layout.leaf("ImageWidgetClass", name + "_Icon", 6, 6, 52, 52,
                    color=rgba("text"), ignorepointer=1)
        layout.leaf("TextWidgetClass", name + "_Number", 4, 2, 16, 16,
                    text=f'"{(index + 1) % 10}"', **text_props(12, "text_dim"))
        layout.children_close()
        layout.close()
    layout.children_close()
    layout.close()

    layout.children_close()
    layout.close()
    return layout.render()


# --- экран 3: escape-меню -------------------------------------------------

MENU_ITEMS = [
    ("Continue", "ПРОДОЛЖИТЬ", "accent"),
    ("Settings", "НАСТРОЙКИ", "text"),
    ("Controls", "УПРАВЛЕНИЕ", "text"),
    ("Sound", "ЗВУК", "text"),
    ("Video", "ГРАФИКА", "text"),
    ("Exit", "ВЫЙТИ", "critical"),
]

STATUS_ROWS = [("Server", "СЕРВЕР"), ("Ping", "ПИНГ"), ("Session", "В СЕССИИ")]


def build_escape() -> str:
    layout = Layout()
    layout.box("PanelWidgetClass", "DZMU_EscapeRoot", 0, 0, 1920, 1080,
               color=rgba("screen", 0.0))
    layout.children_open()

    # затемнение сцены + блокировка кликов по фону
    layout.leaf("PanelWidgetClass", "w_scene_dimmer", 0, 0, 1920, 1080,
                color="0 0 0 0.70", priority=-10, ignorepointer=0)

    panel_frame(layout, "w_panel_menu", 160, 180, 480, 720, None)
    layout.leaf("PanelWidgetClass", "w_panel_menu_TitlePlate", 1, 1, 478, 64,
                color=rgba("header"), ignorepointer=1)
    layout.leaf("TextWidgetClass", "w_panel_menu_Title", 30, 1, 420, 64,
                text='"МЕНЮ"', text__valign=1, **text_props(26, "accent"))

    for index, (key, caption, color) in enumerate(MENU_ITEMS):
        button_y = 88 + index * (64 + 12)
        name = "w_btn_" + key
        layout.box("ButtonWidgetClass", name, 30, button_y, 420, 64,
                   color=rgba("panel"), ignorepointer=0)
        layout.children_open()
        layout.leaf("PanelWidgetClass", name + "_Frame", 0, 0, 420, 64,
                    color=rgba("cell_border"), ignorepointer=1)
        layout.leaf("PanelWidgetClass", name + "_Fill", 1, 1, 418, 62,
                    color=rgba("panel"), ignorepointer=1)
        layout.leaf("PanelWidgetClass", name + "_Marker", 0, 0, 4, 64,
                    color=rgba("border"), ignorepointer=1)
        layout.leaf("TextWidgetClass", name + "_Label", 24, 0, 372, 64,
                    text=f'"{caption}"', text__valign=1, **text_props(18, color))
        layout.children_close()
        layout.close()
    layout.children_close()
    layout.close()

    panel_frame(layout, "w_panel_status", 160, 940, 480, 130, None)
    for index, (key, caption) in enumerate(STATUS_ROWS):
        row_y = 16 + index * 34
        layout.leaf("TextWidgetClass", f"w_status_{key}_Caption", 20, row_y, 200, 22,
                    text=f'"{caption}"', **text_props(13, "text_dim"))
        layout.leaf("TextWidgetClass", f"w_status_{key}_Value", 240, row_y, 220, 22,
                    text='"—"', **text_props(15, "text", align=2))
    layout.children_close()
    layout.close()

    layout.leaf("TextWidgetClass", "w_txt_version", 1400, 1020, 460, 20,
                text='"DZMU 1.0.0"', **text_props(12, "text_dim", align=2))

    layout.children_close()
    layout.close()
    return layout.render()


# --- экран 4: меню действий (вариант A — список у курсора) ----------------

ACTION_ROWS = [
    ("Take", "F", "ВЗЯТЬ"),
    ("Open", "G", "ОТКРЫТЬ"),
    ("Repair", "R", "ПОЧИНИТЬ"),
    ("Drop", "X", "ВЫБРОСИТЬ"),
]


def build_actions() -> str:
    layout = Layout()
    layout.box("PanelWidgetClass", "DZMU_ActionsRoot", 0, 0, 1920, 1080,
               color=rgba("screen", 0.0), ignorepointer=1)
    layout.children_open()

    # привязка к левому нижнему углу курсора: в макете x120 y620
    panel_frame(layout, "w_panel_actions", 120, 620, 420, 260, None)
    layout.leaf("TextWidgetClass", "w_panel_actions_Title", 16, 12, 388, 24,
                text='"—"', **text_props(18, "accent"))
    for index, (key, hotkey, caption) in enumerate(ACTION_ROWS):
        row_y = 44 + index * 48
        name = "w_action_" + key
        layout.box("ButtonWidgetClass", name, 8, row_y, 404, 48,
                   color=rgba("panel"), ignorepointer=0)
        layout.children_open()
        layout.leaf("PanelWidgetClass", name + "_Fill", 0, 0, 404, 48,
                    color=rgba("panel"), ignorepointer=1)
        layout.leaf("PanelWidgetClass", name + "_Marker", 0, 0, 4, 48,
                    color=rgba("accent"), ignorepointer=1, show=0)
        layout.leaf("PanelWidgetClass", name + "_KeyBox", 14, 8, 32, 32,
                    color=rgba("cell_border"), ignorepointer=1)
        layout.leaf("TextWidgetClass", name + "_Key", 14, 8, 32, 32,
                    text=f'"{hotkey}"', text__valign=1,
                    **text_props(15, "text", align=1))
        layout.leaf("ImageWidgetClass", name + "_Icon", 58, 12, 24, 24,
                    color=rgba("text_dim"), ignorepointer=1)
        layout.leaf("TextWidgetClass", name + "_Label", 94, 0, 300, 48,
                    text=f'"{caption}"', text__valign=1, **text_props(17, "text"))
        layout.children_close()
        layout.close()

    layout.leaf("PanelWidgetClass", "w_progress_action_Track", 0, 254, 420, 6,
                color=rgba("bar_empty"), ignorepointer=1)
    layout.leaf("PanelWidgetClass", "w_progress_action", 0, 254, 0, 6,
                color=rgba("accent"), ignorepointer=1)
    for index in range(1, 10):
        layout.leaf("PanelWidgetClass", f"w_progress_action_Notch{index}",
                    index * 42, 254, 1, 6, color=rgba("screen"), ignorepointer=1)
    layout.children_close()
    layout.close()

    layout.children_close()
    layout.close()
    return layout.render()


BUILDERS = {
    "dzmu_inventory.layout": build_inventory,
    "dzmu_hud.layout": build_hud,
    "dzmu_escape_menu.layout": build_escape,
    "dzmu_action_menu.layout": build_actions,
}

HEADER = "// Сгенерировано tools/generate_layouts.py из docs/SPEC.md. Не править вручную.\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true",
                        help="только проверить, что файлы совпадают с генератором")
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    stale: list[str] = []
    for filename, builder in BUILDERS.items():
        content = HEADER + builder()
        target = OUT_DIR / filename
        if args.check:
            current = target.read_text(encoding="utf-8") if target.exists() else ""
            if current != content:
                stale.append(filename)
            continue
        target.write_text(content, encoding="utf-8")
        print(f"написан {target.relative_to(OUT_DIR.parent.parent)}")

    if stale:
        print("layout устарели относительно генератора: " + ", ".join(stale))
        return 1
    if args.check:
        print("все layout совпадают с генератором")
    return 0


if __name__ == "__main__":
    sys.exit(main())
