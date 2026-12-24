using System.Text.Json;
using System.Windows;
using System.Windows.Threading;
using AppDimens.Net.Code.Auto;
using AppDimens.Net.Code.Density;
using AppDimens.Net.Code.Diagonal;
using AppDimens.Net.Code.Fill;
using AppDimens.Net.Code.Fit;
using AppDimens.Net.Code.Fluid;
using AppDimens.Net.Code.Interpolated;
using AppDimens.Net.Code.Logarithmic;
using AppDimens.Net.Code.Percent;
using AppDimens.Net.Code.Perimeter;
using AppDimens.Net.Code.Power;
using AppDimens.Net.Code.Scaled;
using AppDimens.Net.Core;
using AppDimens.Net.Wpf;

namespace DeviceTests;

/// <summary>Records real sizes; device-tests/check.mjs compares them with the kit.</summary>
public static class Program
{
    [STAThread]
    public static void Main()
    {
        var app = new Application { ShutdownMode = ShutdownMode.OnExplicitShutdown };
        foreach (var (w, h) in new[] { (900.0, 600.0), (640.0, 480.0) })
        {
            var window = new SettingsWindow { Width = w, Height = h, WindowStartupLocation = WindowStartupLocation.Manual, Left = 0, Top = 0 };
            window.Show();
            Pump();
            var c = AppDimensWpf.Scope!.Configuration;
            void Emit(Dictionary<string, object> o)
            {
                foreach (var (k, v) in new Dictionary<string, object> { ["platform"] = "wpf", ["w"] = c.ScreenWidthDp, ["h"] = c.ScreenHeightDp, ["dpi"] = c.DensityDpi }) o[k] = v;
                Console.WriteLine("ADRESULT " + JsonSerializer.Serialize(o));
            }
            var tokens = new Dictionary<string, double>
            {
                ["sdp"] = 16.Sdp(), ["hdp"] = 16.Hdp(), ["wdp"] = 16.Wdp(), ["sdpa"] = 16.Sdpa(), ["asdp"] = 16.ASdp(), ["ahdp"] = 16.AHdp(), ["asdpa"] = 16.ASdpa(),
                ["fsdp"] = 16.FSdp(), ["psdp"] = 16.PSdp(), ["pwsdp"] = 16.PWSdp(), ["isdp"] = 16.ISdp(), ["logsdp"] = 16.LOGSdp(), ["dgsdp"] = 16.DGSdp(),
                ["prsdp"] = 16.PRSdp(), ["ftsdp"] = 16.ToFitDp(AppDimensWpf.Scope!), ["flsdp"] = 16.FLSdp(), ["dsdp"] = 16.DSdp(),
            };
            foreach (var (name, value) in tokens) Emit(new() { ["token"] = name, ["base"] = 16, ["value"] = value });
            // {ad:FSdp n} in XAML must give the same number as 16.FSdp() in C#, live after the resize.
            Emit(new() { ["token"] = "fsdp", ["base"] = 20, ["value"] = window.Card.Padding.Left });
            Emit(new() { ["token"] = "fsdp", ["base"] = 13.33, ["value"] = window.Body.RowDefinitions[1].ActualHeight, ["tol"] = 1.0 });
            Emit(new() { ["token"] = "fsdp", ["base"] = 11.67, ["value"] = window.NameLabel.FontSize });
            window.Close();
        }
        app.Shutdown();
    }

    private static void Pump()
    {
        for (var i = 0; i < 20; i++)
        {
            Dispatcher.CurrentDispatcher.Invoke(() => { }, DispatcherPriority.ApplicationIdle);
            Thread.Sleep(25);
        }
    }
}
