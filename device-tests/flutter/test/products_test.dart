import 'package:device_tests/checks.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  for (final (w, h, dpr) in [(390.0, 844.0, 3.0), (300.0, 533.0, 2.0), (800.0, 1280.0, 2.0), (844.0, 390.0, 3.0)]) {
    testWidgets('$w x $h', (tester) async {
      tester.view.devicePixelRatio = dpr;
      tester.view.physicalSize = Size(w * dpr, h * dpr);
      addTearDown(tester.view.reset);
      await recordScreen(tester, 'flutter-host');
    });
  }
}
