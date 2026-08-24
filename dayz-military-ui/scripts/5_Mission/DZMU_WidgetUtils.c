// Безопасные обёртки над FindAnyWidget. Каждый вызов проверяет null,
// потому что отсутствующий widget ID в DayZ не бросает исключение.

class DZMU_WidgetUtils
{
    static Widget Find(Widget root, string name)
    {
        if (!root)
            return null;

        return root.FindAnyWidget(name);
    }

    static TextWidget FindText(Widget root, string name)
    {
        Widget found = Find(root, name);
        if (!found)
            return null;

        return TextWidget.Cast(found);
    }

    static ImageWidget FindImage(Widget root, string name)
    {
        Widget found = Find(root, name);
        if (!found)
            return null;

        return ImageWidget.Cast(found);
    }

    static ButtonWidget FindButton(Widget root, string name)
    {
        Widget found = Find(root, name);
        if (!found)
            return null;

        return ButtonWidget.Cast(found);
    }

    static bool SetText(Widget root, string name, string value)
    {
        TextWidget target = FindText(root, name);
        if (!target)
            return false;

        target.SetText(value);
        return true;
    }

    static bool SetColor(Widget root, string name, int color)
    {
        Widget target = Find(root, name);
        if (!target)
            return false;

        target.SetColor(color);
        return true;
    }

    static bool SetShow(Widget root, string name, bool visible)
    {
        Widget target = Find(root, name);
        if (!target)
            return false;

        target.Show(visible);
        return true;
    }

    // Ширина заливки по доле 0..1 при фиксированной ширине дорожки.
    static bool SetFill(Widget root, string name, float ratio, float trackWidth)
    {
        Widget target = Find(root, name);
        if (!target)
            return false;

        float clamped = ratio;
        if (clamped < 0.0)
            clamped = 0.0;
        if (clamped > 1.0)
            clamped = 1.0;

        float width;
        float height;
        target.GetSize(width, height);
        target.SetSize(trackWidth * clamped, height);
        return true;
    }
}
