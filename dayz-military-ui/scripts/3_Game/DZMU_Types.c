// DTO уровня 3_Game. Простые типы без наследования от loader-классов.

class DZMU_VitalState
{
    string Key;
    int Filled;
    bool Critical;
}

class DZMU_ActionEntry
{
    string Key;
    string Hotkey;
    string Caption;
    bool Enabled;
}

class DZMU_SessionStatus
{
    string ServerName;
    int PingMs;
    int SessionSeconds;
}
