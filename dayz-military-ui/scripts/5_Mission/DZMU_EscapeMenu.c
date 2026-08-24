// Экран 3 — escape-меню. Три состояния кнопки описаны в docs/SPEC.md.

class DZMU_EscapeMenu extends UIScriptedMenu
{
    protected ref array<string> m_ButtonNames;
    protected string m_HoveredButton;
    protected string m_PressedButton;

    void DZMU_EscapeMenu()
    {
        m_ButtonNames = new array<string>;
        m_ButtonNames.Insert("w_btn_Continue");
        m_ButtonNames.Insert("w_btn_Settings");
        m_ButtonNames.Insert("w_btn_Controls");
        m_ButtonNames.Insert("w_btn_Sound");
        m_ButtonNames.Insert("w_btn_Video");
        m_ButtonNames.Insert("w_btn_Exit");
        m_HoveredButton = "";
        m_PressedButton = "";
    }

    override Widget Init()
    {
        layoutRoot = GetGame().GetWorkspace().CreateWidgets(DZMU_Layouts.ESCAPE_MENU);
        if (!layoutRoot)
            return null;

        layoutRoot.SetHandler(this);

        int index = 0;
        while (index < m_ButtonNames.Count())
        {
            ApplyNormalState(m_ButtonNames.Get(index));
            index = index + 1;
        }

        return layoutRoot;
    }

    override void OnShow()
    {
        super.OnShow();
        GetGame().GetInput().ChangeGameFocus(1);
        GetGame().GetUIManager().ShowUICursor(true);
        RefreshStatus();
    }

    override void OnHide()
    {
        super.OnHide();
        GetGame().GetInput().ResetGameFocus();
        GetGame().GetUIManager().ShowUICursor(false);
    }

    void RefreshStatus()
    {
        if (!layoutRoot)
            return;

        DZMU_SessionStatus status = ReadSessionStatus();
        if (!status)
            return;

        DZMU_WidgetUtils.SetText(layoutRoot, "w_status_Server_Value", status.ServerName);
        DZMU_WidgetUtils.SetText(layoutRoot, "w_status_Ping_Value", status.PingMs.ToString() + " МС");
        DZMU_WidgetUtils.SetText(layoutRoot, "w_status_Session_Value", FormatDuration(status.SessionSeconds));
    }

    protected DZMU_SessionStatus ReadSessionStatus()
    {
        DZMU_SessionStatus status = new DZMU_SessionStatus();
        status.ServerName = "—";
        status.PingMs = 0;
        status.SessionSeconds = 0;
        return status;
    }

    protected string FormatDuration(int totalSeconds)
    {
        int hours = totalSeconds / 3600;
        int minutes = (totalSeconds - hours * 3600) / 60;
        string minutesText = minutes.ToString();
        if (minutes < 10)
            minutesText = "0" + minutesText;

        return hours.ToString() + ":" + minutesText;
    }

    // --- состояния кнопки -------------------------------------------------

    protected void ApplyNormalState(string name)
    {
        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Frame", DZMU_Theme.COLOR_CELL_BORDER);
        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Fill", DZMU_Theme.COLOR_PANEL);
        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Marker", DZMU_Theme.COLOR_BORDER);
        SetMarkerWidth(name, DZMU_Theme.MARKER_NORMAL_W);
        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Label", LabelColor(name));
    }

    protected void ApplyHoverState(string name)
    {
        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Frame", DZMU_Theme.COLOR_BORDER);
        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Fill", DZMU_Theme.COLOR_HEADER);
        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Marker", DZMU_Theme.COLOR_ACCENT);
        SetMarkerWidth(name, DZMU_Theme.MARKER_NORMAL_W);
        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Label", DZMU_Theme.COLOR_WHITE);
    }

    protected void ApplyPressState(string name)
    {
        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Frame", DZMU_Theme.COLOR_ACCENT);
        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Fill", DZMU_Theme.COLOR_PRESS);
        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Marker", DZMU_Theme.COLOR_ACCENT);
        SetMarkerWidth(name, DZMU_Theme.MARKER_PRESSED_W);
        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Label", DZMU_Theme.COLOR_ACCENT);
    }

    protected void SetMarkerWidth(string name, int width)
    {
        Widget marker = DZMU_WidgetUtils.Find(layoutRoot, name + "_Marker");
        if (!marker)
            return;

        float currentWidth;
        float currentHeight;
        marker.GetSize(currentWidth, currentHeight);
        marker.SetSize(width, currentHeight);
    }

    protected int LabelColor(string name)
    {
        if (name == "w_btn_Continue")
            return DZMU_Theme.COLOR_ACCENT;
        if (name == "w_btn_Exit")
            return DZMU_Theme.COLOR_CRITICAL;

        return DZMU_Theme.COLOR_TEXT;
    }

    protected bool IsMenuButton(string name)
    {
        return m_ButtonNames.Find(name) >= 0;
    }

    // --- события ----------------------------------------------------------

    override bool OnMouseEnter(Widget w, int x, int y)
    {
        if (!w)
            return false;

        string name = w.GetName();
        if (!IsMenuButton(name))
            return false;

        m_HoveredButton = name;
        ApplyHoverState(name);
        return true;
    }

    override bool OnMouseLeave(Widget w, Widget enterW, int x, int y)
    {
        if (!w)
            return false;

        string name = w.GetName();
        if (!IsMenuButton(name))
            return false;

        if (m_HoveredButton == name)
            m_HoveredButton = "";
        if (m_PressedButton == name)
            m_PressedButton = "";

        ApplyNormalState(name);
        return true;
    }

    override bool OnMouseButtonDown(Widget w, int x, int y, int button)
    {
        if (!w || button != MouseState.LEFT)
            return false;

        string name = w.GetName();
        if (!IsMenuButton(name))
            return false;

        m_PressedButton = name;
        ApplyPressState(name);
        return true;
    }

    override bool OnClick(Widget w, int x, int y, int button)
    {
        if (!w || button != MouseState.LEFT)
            return false;

        string name = w.GetName();
        if (!IsMenuButton(name))
            return false;

        m_PressedButton = "";
        ApplyHoverState(name);
        return HandleMenuAction(name);
    }

    protected bool HandleMenuAction(string name)
    {
        UIManager manager = GetGame().GetUIManager();
        if (!manager)
            return false;

        if (name == "w_btn_Continue")
        {
            manager.Back();
            return true;
        }

        if (name == "w_btn_Exit")
        {
            manager.Back();
            GetGame().GetMission().AbortMission();
            return true;
        }

        // Настройки/управление/звук/графика открывают ванильные экраны игры.
        return true;
    }
}
