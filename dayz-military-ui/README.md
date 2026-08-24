# DayZ Military UI

Реализация UI-макета из `docs/SPEC.md` в виде DayZ-мода: четыре экрана в `.layout`
плюс Enforce Script для привязки виджетов к данным.

## Что внутри

| путь | что это |
| --- | --- |
| `config.cpp`, `$PBOPREFIX$` | описание мода, prefix `dayzmilitaryui` |
| `gui/layouts/*.layout` | 4 экрана, генерируются из спеки |
| `scripts/3_Game/` | токены оформления и DTO |
| `scripts/5_Mission/` | меню, HUD и подключение к миссии |
| `tools/` | генератор layout и проверки |
| `docs/SPEC.md`, `docs/reference-mockups.html` | исходная спека и референс-макеты |

## Экраны

| layout | экран SPEC | корневой widget |
| --- | --- | --- |
| `dzmu_inventory.layout` | 1 — инвентарь (Tab) | `DZMU_InventoryRoot` |
| `dzmu_hud.layout` | 2 — HUD | `DZMU_HudRoot` |
| `dzmu_escape_menu.layout` | 3 — escape-меню | `DZMU_EscapeRoot` |
| `dzmu_action_menu.layout` | 4 — меню действий, **вариант A** (список у курсора) | `DZMU_ActionsRoot` |

Имена зон из спеки сохранены как widget ID: `w_panel_ground`, `w_panel_cargo`,
`w_preview_player`, `w_preview_hands`, `w_txt_weight`, `w_txt_hint`,
`w_hud_compass`, `w_hud_vitals`, `w_hud_quickbar`, `w_panel_menu`,
`w_panel_status`, `w_txt_version`, `w_panel_actions`, `w_progress_action`.

## Координаты

Спека задаёт пиксели базы 1920×1080, поэтому все виджеты используют пиксельный
режим (`hexactpos`/`vexactpos`/`hexactsize`/`vexactsize` = 1), а размеры текста
зафиксированы через `"exact text" 1` + `"exact text size"` — `text_proportion`
не применяется (`knowledge/03_LAYOUT_UI_RU.md`).

Layout-файлы **генерируются**: правьте `tools/generate_layouts.py`, не `.layout`.

```bash
python3 tools/generate_layouts.py          # перегенерировать
python3 tools/generate_layouts.py --check  # проверить, что файлы не разошлись
./tools/check.sh                           # генератор + validate_layout + audit
```

## Подключение

`scripts/5_Mission/DZMU_MissionGameplay.c` создаёт HUD при `OnInit()` и открывает
экраны через `ShowScriptedMenu`. Привязку клавиш Tab/Esc к
`ToggleDzmuInventory()` / `ToggleDzmuEscapeMenu()` делайте в своём обработчике
ввода — мод намеренно не перехватывает ванильные бинды сам.

Данные подаются методами: `SetWeight`, `SetCargoUsage`, `SetCargoCellOccupied`,
`SetSlotOccupied`, `SetHandsItem` (инвентарь); `SetHeading`, `SetVital`,
`ApplyVitals`, `SetActiveQuickbarSlot` (HUD); `SetTitle`, `MoveToCursor`,
`SetRow`, `SelectRow`, `SetProgress` (меню действий).

## Что ещё требуется от арт-отдела

Согласно `docs/SPEC.md`: рендер 3D-превью персонажа и предмета в руках,
иконки предметов под ячейку 64×64 и спрайты рамок слота (пустой, занятый,
наведение, недопустимо). Сейчас `ImageWidgetClass` объявлены без `image`, чтобы
подставить `.paa` без правки структуры.

## Ограничения

Мод собран и проверен статически (`tools/check.sh`); в DayZDiag или на
выделенном сервере он не запускался.
