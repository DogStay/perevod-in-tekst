class CfgPatches
{
    class DZMU_DayZMilitaryUI
    {
        requiredVersion = 0.1;
        requiredAddons[] = {"DZ_Data"};
    };
};

class CfgMods
{
    class DayZMilitaryUI
    {
        dir = "DayZMilitaryUI";
        name = "DayZ Military UI";
        type = "mod";
        dependencies[] = {"Game", "Mission"};

        class defs
        {
            class gameScriptModule
            {
                value = "";
                files[] = {"dayzmilitaryui/scripts/3_Game"};
            };
            class missionScriptModule
            {
                value = "";
                files[] = {"dayzmilitaryui/scripts/5_Mission"};
            };
        };
    };
};
