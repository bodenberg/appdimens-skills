import SwiftUI
import AppDimensDynamic

// Eval case c13 (new-screen-declared-base), written by an agent; only `.measured` was added.

// Values named by the size on the 393x852 base screen.
enum Dimens {
    static var space4: CGFloat { 3.05.asdp }
    static var space12: CGFloat { 9.16.asdp }
    static var space16: CGFloat { 12.21.asdp }
    static var avatar64: CGFloat { 48.85.asdp }
    static var text13: CGFloat { 9.92.assp }
    static var text17: CGFloat { 12.98.assp }
    static var text22: CGFloat { 16.79.assp }
}

struct SettingsView: View {
    @State private var notifications = true
    @State private var darkMode = false
    @State private var sounds = true
    @State private var location = false

    var body: some View {
        NavigationStack {
            List {
                Section {
                    ProfileHeader(name: "Alex Morgan", email: "alex@example.com")
                }
                Section("Preferences") {
                    SettingToggle(title: "Notifications", isOn: $notifications)
                    SettingToggle(title: "Dark mode", isOn: $darkMode)
                    SettingToggle(title: "Sounds", isOn: $sounds)
                    SettingToggle(title: "Location", isOn: $location)
                }
            }
            .navigationTitle("Settings")
        }
    }
}

struct ProfileHeader: View {
    let name: String
    let email: String

    var body: some View {
        HStack(spacing: Dimens.space16) {
            Image(systemName: "person.crop.circle.fill")
                .resizable()
                .foregroundStyle(.secondary)
                .frame(width: Dimens.avatar64, height: Dimens.avatar64)
                .accessibilityHidden(true)
                .measured("avatar")
            VStack(alignment: .leading, spacing: Dimens.space4) {
                Text(name).font(.system(size: Dimens.text22, weight: .semibold))
                    .measured("name")
                Text(email)
                    .font(.system(size: Dimens.text13))
                    .foregroundStyle(.secondary)
            }
        }
        .padding(.vertical, Dimens.space12)
        .accessibilityElement(children: .combine)
    }
}

private struct SettingToggle: View {
    let title: String
    @Binding var isOn: Bool

    var body: some View {
        Toggle(isOn: $isOn) {
            Text(title).font(.system(size: Dimens.text17))
        }
    }
}
