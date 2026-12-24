import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'main.dart';
import 'products.dart';
import 'record.dart';

/// Shared by the widget test (host) and the integration test (device).
Future<void> recordScreen(WidgetTester tester, String platform) async {
  await tester.pumpWidget(app());
  await tester.pumpAndSettle();
  final context = tester.element(find.byType(ProductsScreen));
  tokens().forEach((name, value) => emit(context, platform, {'token': name, 'base': 16, 'value': value}));

  final media = MediaQuery.of(context);
  final cards = find.byType(ProductCard);
  final first = tester.getRect(cards.at(0));
  final image = tester.getRect(find.byType(AspectRatio).at(0));
  void size(String name, num design, double value) => emit(context, platform, {'screen': 'c12 products', 'name': name, 'design': design, 'value': value, 'tol': 0.05});
  size('image ratio × 100', 133.333, image.width / image.height * 100);
  if (media.size.width != 390 || media.size.height != 844) return;
  final title = tester.widget<Text>(find.textContaining('Product with').at(0));
  size('screen padding', 16, first.left);
  size('card padding', 16, image.left - first.left);
  size('title font', 18, title.style!.fontSize!);
  if (tester.any(cards.at(1))) size('list gap', 12, tester.getRect(cards.at(1)).top - first.bottom);
}
