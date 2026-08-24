// Экран 2 — HUD: компас, показатели, быстрый доступ.
// Центр экрана остаётся чистым, HUD не перехватывает указатель.

class DZMU_Hud
{
    protected Widget m_Root;
    protected int m_ActiveQuickbarSlot;

    void DZMU_Hud()
    {
        m_ActiveQuickbarSlot = -1;
    }

    Widget Init()
    {
        m_Root = GetGame().GetWorkspace().CreateWidgets(DZMU_Layouts.HUD);
        if (!m_Root)
            return null;

        int index = 0;
        while (index < DZMU_Theme.QUICKBAR_SLOTS)
        {
            ApplyQuickbarSlotState(index, false);
            index = index + 1;
        }

        return m_Root;
    }

    void Show(bool visible)
    {
        if (!m_Root)
            return;

        m_Root.Show(visible);
    }

    // --- компас -----------------------------------------------------------

    // heading в градусах 0..360; шаг засечки 20 px, полный оборот = 720 px.
    void SetHeading(float heading)
    {
        if (!m_Root)
            return;

        Widget compass = DZMU_WidgetUtils.Find(m_Root, "w_hud_compass");
        if (!compass)
            return;

        float normalized = heading;
        while (normalized < 0.0)
            normalized = normalized + 360.0;
        while (normalized >= 360.0)
            normalized = normalized - 360.0;

        int pointIndex = 0;
        while (pointIndex < 7)
        {
            float offset = 360.0 - normalized + pointIndex * 60.0;
            DZMU_WidgetUtils.SetShow(m_Root, "w_hud_compass_Point" + pointIndex.ToString(),
                offset >= 0.0 && offset <= 360.0);
            pointIndex = pointIndex + 1;
        }
    }

    // --- показатели -------------------------------------------------------

    void SetVital(string key, int filled, bool critical)
    {
        if (!m_Root)
            return;

        int clamped = filled;
        if (clamped < 0)
            clamped = 0;
        if (clamped > DZMU_Theme.VITAL_SEGMENTS)
            clamped = DZMU_Theme.VITAL_SEGMENTS;

        int fillColor = DZMU_Theme.COLOR_ACCENT;
        if (critical)
            fillColor = DZMU_Theme.COLOR_CRITICAL;

        int index = 0;
        while (index < DZMU_Theme.VITAL_SEGMENTS)
        {
            string segmentName = "w_vital_" + key + "_Seg";
            if (index < 10)
                segmentName = segmentName + "0";
            segmentName = segmentName + index.ToString();

            int color = DZMU_Theme.COLOR_BAR_EMPTY;
            if (index < clamped)
                color = fillColor;

            DZMU_WidgetUtils.SetColor(m_Root, segmentName, color);
            index = index + 1;
        }

        int iconColor = DZMU_Theme.COLOR_TEXT_DIM;
        if (critical)
            iconColor = DZMU_Theme.COLOR_CRITICAL;

        DZMU_WidgetUtils.SetColor(m_Root, "w_vital_" + key + "_Icon", iconColor);
    }

    void ApplyVitals(array<ref DZMU_VitalState> states)
    {
        if (!states)
            return;

        int index = 0;
        while (index < states.Count())
        {
            DZMU_VitalState state = states.Get(index);
            if (state)
                SetVital(state.Key, state.Filled, state.Critical);
            index = index + 1;
        }
    }

    // --- быстрый доступ ---------------------------------------------------

    void SetActiveQuickbarSlot(int slot)
    {
        if (!m_Root)
            return;

        if (m_ActiveQuickbarSlot >= 0)
            ApplyQuickbarSlotState(m_ActiveQuickbarSlot, false);

        m_ActiveQuickbarSlot = slot;
        if (slot >= 0)
            ApplyQuickbarSlotState(slot, true);
    }

    protected void ApplyQuickbarSlotState(int slot, bool active)
    {
        if (slot < 0 || slot >= DZMU_Theme.QUICKBAR_SLOTS)
            return;

        string name = "w_hud_quickbar_Slot" + slot.ToString();
        int frameColor = DZMU_Theme.COLOR_CELL_BORDER;
        if (active)
            frameColor = DZMU_Theme.COLOR_ACCENT;

        DZMU_WidgetUtils.SetColor(m_Root, name + "_Frame", frameColor);
    }
}
