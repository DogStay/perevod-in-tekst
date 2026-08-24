// Экран 4, вариант A — список действий у курсора.
// Панель привязана к левому нижнему углу курсора и не выходит за экран.

class DZMU_ActionMenu extends UIScriptedMenu
{
    protected static const float PANEL_WIDTH = 420.0;
    protected static const float PANEL_HEIGHT = 260.0;
    protected static const float PROGRESS_TRACK_WIDTH = 420.0;

    protected ref array<string> m_RowKeys;
    protected int m_SelectedRow;

    void DZMU_ActionMenu()
    {
        m_RowKeys = new array<string>;
        m_RowKeys.Insert("Take");
        m_RowKeys.Insert("Open");
        m_RowKeys.Insert("Repair");
        m_RowKeys.Insert("Drop");
        m_SelectedRow = -1;
    }

    override Widget Init()
    {
        layoutRoot = GetGame().GetWorkspace().CreateWidgets(DZMU_Layouts.ACTION_MENU);
        if (!layoutRoot)
            return null;

        layoutRoot.SetHandler(this);
        ClearSelection();
        SetProgress(0.0);
        return layoutRoot;
    }

    override void OnShow()
    {
        super.OnShow();
        GetGame().GetUIManager().ShowUICursor(true);
    }

    override void OnHide()
    {
        super.OnHide();
        GetGame().GetUIManager().ShowUICursor(false);
    }

    void SetTitle(string caption)
    {
        DZMU_WidgetUtils.SetText(layoutRoot, "w_panel_actions_Title", caption);
    }

    // Курсор задаёт левый нижний угол панели; координаты в пикселях базы 1920x1080.
    void MoveToCursor(float cursorX, float cursorY)
    {
        Widget panel = DZMU_WidgetUtils.Find(layoutRoot, "w_panel_actions");
        if (!panel)
            return;

        float targetX = cursorX;
        float targetY = cursorY - PANEL_HEIGHT;

        if (targetX < 0.0)
            targetX = 0.0;
        if (targetX + PANEL_WIDTH > DZMU_Theme.BASE_WIDTH)
            targetX = DZMU_Theme.BASE_WIDTH - PANEL_WIDTH;
        if (targetY < 0.0)
            targetY = 0.0;
        if (targetY + PANEL_HEIGHT > DZMU_Theme.BASE_HEIGHT)
            targetY = DZMU_Theme.BASE_HEIGHT - PANEL_HEIGHT;

        panel.SetPos(targetX, targetY);
    }

    bool SetRow(int rowIndex, string caption, bool enabled)
    {
        if (rowIndex < 0 || rowIndex >= m_RowKeys.Count())
            return false;

        string name = "w_action_" + m_RowKeys.Get(rowIndex);
        DZMU_WidgetUtils.SetText(layoutRoot, name + "_Label", caption);

        int labelColor = DZMU_Theme.COLOR_TEXT;
        if (!enabled)
            labelColor = DZMU_Theme.COLOR_TEXT_DIM;

        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Label", labelColor);
        return true;
    }

    void ClearSelection()
    {
        int index = 0;
        while (index < m_RowKeys.Count())
        {
            ApplyRowState(index, false);
            index = index + 1;
        }
        m_SelectedRow = -1;
    }

    bool SelectRow(int rowIndex)
    {
        if (rowIndex < 0 || rowIndex >= m_RowKeys.Count())
            return false;

        if (m_SelectedRow >= 0)
            ApplyRowState(m_SelectedRow, false);

        m_SelectedRow = rowIndex;
        ApplyRowState(rowIndex, true);
        return true;
    }

    protected void ApplyRowState(int rowIndex, bool selected)
    {
        if (rowIndex < 0 || rowIndex >= m_RowKeys.Count())
            return;

        string name = "w_action_" + m_RowKeys.Get(rowIndex);
        int fillColor = DZMU_Theme.COLOR_PANEL;
        if (selected)
            fillColor = DZMU_Theme.COLOR_HEADER;

        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Fill", fillColor);
        DZMU_WidgetUtils.SetShow(layoutRoot, name + "_Marker", selected);
    }

    void SetProgress(float ratio)
    {
        DZMU_WidgetUtils.SetFill(layoutRoot, "w_progress_action", ratio, PROGRESS_TRACK_WIDTH);
    }

    protected int RowIndexFromWidget(Widget w)
    {
        if (!w)
            return -1;

        string name = w.GetName();
        int index = 0;
        while (index < m_RowKeys.Count())
        {
            if (name == "w_action_" + m_RowKeys.Get(index))
                return index;
            index = index + 1;
        }

        return -1;
    }

    override bool OnMouseEnter(Widget w, int x, int y)
    {
        int rowIndex = RowIndexFromWidget(w);
        if (rowIndex < 0)
            return false;

        return SelectRow(rowIndex);
    }

    override bool OnClick(Widget w, int x, int y, int button)
    {
        if (button != MouseState.LEFT)
            return false;

        int rowIndex = RowIndexFromWidget(w);
        if (rowIndex < 0)
            return false;

        SelectRow(rowIndex);
        return PerformRow(rowIndex);
    }

    // Клиент только отправляет намерение; действие исполняет сервер.
    protected bool PerformRow(int rowIndex)
    {
        if (rowIndex < 0 || rowIndex >= m_RowKeys.Count())
            return false;

        SetProgress(0.0);
        return true;
    }
}
