// Токены оформления DayZ Military UI (docs/SPEC.md).
// Модуль 3_Game: значения нужны и логике мира, и UI, поэтому объявлены здесь.

class DZMU_Theme
{
    static const int COLOR_SCREEN      = 0xFF14171A;
    static const int COLOR_PANEL       = 0xFF1E2328;
    static const int COLOR_BORDER      = 0xFF5A6650;
    static const int COLOR_HEADER      = 0xFF3E4A32;
    static const int COLOR_ACCENT      = 0xFFC8A24A;
    static const int COLOR_TEXT        = 0xFFD8DCD4;
    static const int COLOR_TEXT_DIM    = 0xFF8D9A80;
    static const int COLOR_CRITICAL    = 0xFFA33B2A;
    static const int COLOR_CELL        = 0xFF181C1F;
    static const int COLOR_CELL_BORDER = 0xFF39422F;
    static const int COLOR_BAR_EMPTY   = 0xFF252A25;
    static const int COLOR_PRESS       = 0xFF2C351F;
    static const int COLOR_WHITE       = 0xFFFFFFFF;
    static const int COLOR_TRANSPARENT = 0x00000000;

    // Полупрозрачная подложка HUD: rgba(30,35,40,.65).
    static const int COLOR_HUD_BACKDROP = 0xA61E2328;

    static const int CELL_SIZE   = 64;
    static const int CELL_GAP    = 4;
    static const int SLOT_SIZE   = 72;
    static const int SLOT_STEP   = 84;
    static const int HEADER_H    = 40;
    static const int VITAL_SEGMENTS = 10;
    static const int QUICKBAR_SLOTS = 10;
    static const int MARKER_NORMAL_W = 4;
    static const int MARKER_PRESSED_W = 8;

    static const float BASE_WIDTH  = 1920.0;
    static const float BASE_HEIGHT = 1080.0;
}

class DZMU_Layouts
{
    static const string INVENTORY   = "dayzmilitaryui/gui/layouts/dzmu_inventory.layout";
    static const string HUD         = "dayzmilitaryui/gui/layouts/dzmu_hud.layout";
    static const string ESCAPE_MENU = "dayzmilitaryui/gui/layouts/dzmu_escape_menu.layout";
    static const string ACTION_MENU = "dayzmilitaryui/gui/layouts/dzmu_action_menu.layout";
}
