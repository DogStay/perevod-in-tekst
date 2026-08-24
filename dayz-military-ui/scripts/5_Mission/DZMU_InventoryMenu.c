// Экран 1 — инвентарь (Tab): земля, cargo снаряжения, превью персонажа и рук.

class DZMU_InventoryMenu extends UIScriptedMenu
{
    protected static const float CARGO_TRACK_WIDTH = 588.0;
    protected static const float HANDS_TRACK_WIDTH = 224.0;

    protected ref array<string> m_CargoSections;
    protected ref array<string> m_EquipmentSlots;

    void DZMU_InventoryMenu()
    {
        m_CargoSections = new array<string>;
        m_CargoSections.Insert("Backpack");
        m_CargoSections.Insert("Vest");
        m_CargoSections.Insert("Jacket");
        m_CargoSections.Insert("Pants");

        m_EquipmentSlots = new array<string>;
        m_EquipmentSlots.Insert("Helmet");
        m_EquipmentSlots.Insert("Mask");
        m_EquipmentSlots.Insert("Headset");
        m_EquipmentSlots.Insert("Glasses");
        m_EquipmentSlots.Insert("Jacket");
        m_EquipmentSlots.Insert("Vest");
        m_EquipmentSlots.Insert("Backpack");
        m_EquipmentSlots.Insert("Holster");
        m_EquipmentSlots.Insert("Belt");
        m_EquipmentSlots.Insert("Gloves");
        m_EquipmentSlots.Insert("Pants");
        m_EquipmentSlots.Insert("Boots");
    }

    override Widget Init()
    {
        layoutRoot = GetGame().GetWorkspace().CreateWidgets(DZMU_Layouts.INVENTORY);
        if (!layoutRoot)
            return null;

        layoutRoot.SetHandler(this);
        ResetEquipmentSlots();
        return layoutRoot;
    }

    override void OnShow()
    {
        super.OnShow();
        GetGame().GetInput().ChangeGameFocus(1);
        GetGame().GetUIManager().ShowUICursor(true);
    }

    override void OnHide()
    {
        super.OnHide();
        GetGame().GetInput().ResetGameFocus();
        GetGame().GetUIManager().ShowUICursor(false);
    }

    protected void ResetEquipmentSlots()
    {
        int index = 0;
        while (index < m_EquipmentSlots.Count())
        {
            SetSlotOccupied(m_EquipmentSlots.Get(index), false);
            index = index + 1;
        }
    }

    // --- заголовок панели земли ------------------------------------------

    void SetGroundSource(string caption)
    {
        DZMU_WidgetUtils.SetText(layoutRoot, "w_panel_ground_Source", caption);
    }

    // --- вес --------------------------------------------------------------

    void SetWeight(float current, float maximum)
    {
        string text = "ВЕС " + current.ToString() + " / " + maximum.ToString() + " КГ";
        DZMU_WidgetUtils.SetText(layoutRoot, "w_txt_weight", text);

        int color = DZMU_Theme.COLOR_ACCENT;
        if (maximum > 0.0 && current > maximum)
            color = DZMU_Theme.COLOR_CRITICAL;

        DZMU_WidgetUtils.SetColor(layoutRoot, "w_txt_weight", color);
    }

    // --- cargo ------------------------------------------------------------

    bool SetCargoUsage(string section, int used, int total)
    {
        if (m_CargoSections.Find(section) < 0)
            return false;

        string prefix = "w_cargo_" + section;
        DZMU_WidgetUtils.SetText(layoutRoot, prefix + "_Count",
            used.ToString() + " / " + total.ToString());

        float ratio = 0.0;
        if (total > 0)
            ratio = used / (float)total;

        DZMU_WidgetUtils.SetFill(layoutRoot, prefix + "_FillValue", ratio, CARGO_TRACK_WIDTH);
        return true;
    }

    bool SetCargoCellOccupied(string section, int cellIndex, bool occupied)
    {
        if (m_CargoSections.Find(section) < 0)
            return false;

        return SetCellOccupied("w_cargo_" + section, cellIndex, occupied);
    }

    bool SetGroundCellOccupied(int cellIndex, bool occupied)
    {
        return SetCellOccupied("w_panel_ground", cellIndex, occupied);
    }

    protected bool SetCellOccupied(string prefix, int cellIndex, bool occupied)
    {
        if (cellIndex < 0)
            return false;

        string name = prefix + "_Cell";
        if (cellIndex < 10)
            name = name + "0";
        name = name + cellIndex.ToString();

        if (!DZMU_WidgetUtils.SetShow(layoutRoot, name + "_Occupied", occupied))
            return false;

        int frameColor = DZMU_Theme.COLOR_TRANSPARENT;
        if (occupied)
            frameColor = DZMU_Theme.COLOR_CELL_BORDER;

        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Frame", frameColor);
        return true;
    }

    // --- слоты снаряжения -------------------------------------------------

    bool SetSlotOccupied(string slot, bool occupied)
    {
        if (m_EquipmentSlots.Find(slot) < 0)
            return false;

        string name = "w_slot_" + slot;
        if (!DZMU_WidgetUtils.SetShow(layoutRoot, name + "_Occupied", occupied))
            return false;

        int iconColor = DZMU_Theme.COLOR_TEXT_DIM;
        if (occupied)
            iconColor = DZMU_Theme.COLOR_TEXT;

        DZMU_WidgetUtils.SetColor(layoutRoot, name + "_Icon", iconColor);
        return true;
    }

    // --- предмет в руках --------------------------------------------------

    void SetHandsItem(string name, int ammo, int reserve, string fireMode, float health)
    {
        DZMU_WidgetUtils.SetText(layoutRoot, "w_preview_hands_Name", name);
        DZMU_WidgetUtils.SetText(layoutRoot, "w_preview_hands_Ammo",
            ammo.ToString() + " / " + reserve.ToString() + " · " + fireMode);
        DZMU_WidgetUtils.SetFill(layoutRoot, "w_preview_hands_HealthValue", health, HANDS_TRACK_WIDTH);

        int healthColor = DZMU_Theme.COLOR_ACCENT;
        if (health <= 0.25)
            healthColor = DZMU_Theme.COLOR_CRITICAL;

        DZMU_WidgetUtils.SetColor(layoutRoot, "w_preview_hands_HealthValue", healthColor);
    }

    void SetHandsAttachment(string key, string caption)
    {
        DZMU_WidgetUtils.SetText(layoutRoot, "w_preview_hands_" + key, caption);
    }

    void ClearHands()
    {
        SetHandsItem("—", 0, 0, "—", 0.0);
        SetHandsAttachment("Optics", "ПРИЦЕЛ —");
        SetHandsAttachment("Suppressor", "ГЛУШИТЕЛЬ —");
        SetHandsAttachment("Magazine", "МАГАЗИН —");
    }
}
