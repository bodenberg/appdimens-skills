using System.Windows;
using AppDimens.Net.Wpf;

namespace DeviceTests;

public partial class SettingsWindow : Window
{
    public SettingsWindow()
    {
        AppDimensWpf.Initialize(this);   // must run before InitializeComponent
        InitializeComponent();
    }
}
