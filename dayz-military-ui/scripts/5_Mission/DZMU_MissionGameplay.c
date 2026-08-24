// Точка подключения экранов к миссии: Tab — инвентарь, Esc — меню, HUD всегда.

modded class MissionGameplay
{
    protected ref DZMU_Hud m_DzmuHud;
    protected ref DZMU_InventoryMenu m_DzmuInventory;
    protected ref DZMU_EscapeMenu m_DzmuEscapeMenu;

    override void OnInit()
    {
        super.OnInit();

        if (!m_DzmuHud)
        {
            m_DzmuHud = new DZMU_Hud();
            m_DzmuHud.Init();
        }
    }

    override void OnMissionFinish()
    {
        if (m_DzmuHud)
            m_DzmuHud.Show(false);

        super.OnMissionFinish();
    }

    DZMU_Hud GetDzmuHud()
    {
        return m_DzmuHud;
    }

    void ToggleDzmuInventory()
    {
        UIManager manager = GetGame().GetUIManager();
        if (!manager)
            return;

        if (manager.IsMenuOpen(MENU_INVENTORY))
        {
            manager.Back();
            return;
        }

        if (!m_DzmuInventory)
            m_DzmuInventory = new DZMU_InventoryMenu();

        manager.ShowScriptedMenu(m_DzmuInventory, null);
    }

    void ToggleDzmuEscapeMenu()
    {
        UIManager manager = GetGame().GetUIManager();
        if (!manager)
            return;

        if (!m_DzmuEscapeMenu)
            m_DzmuEscapeMenu = new DZMU_EscapeMenu();

        manager.ShowScriptedMenu(m_DzmuEscapeMenu, null);
    }
}
