import 'package:flutter/material.dart';
import 'package:appdimens_flutter/appdimens.dart';
import 'package:appdimens_auto/appdimens_auto.dart';

// Eval case c12 (claude-design-to-flutter), written by an agent; the network image became a color box.

/// Values named by the design px on the 390x844 frame.
abstract final class Dimens {
  static double get space12 => 9.23.asdp;
  static double get space16 => 12.31.asdp;
  static double get radius12 => 9.23.asdp;
  static double get text18 => 13.85.assp;
}

class Product {
  const Product({required this.title, required this.imageUrl});
  final String title;
  final String imageUrl;
}

class ProductsScreen extends StatelessWidget {
  const ProductsScreen({super.key, required this.products, required this.bottomBar});
  final List<Product> products;
  final Widget bottomBar;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: ListView.separated(
          padding: EdgeInsets.all(Dimens.space16),
          itemCount: products.length,
          separatorBuilder: (_, __) => SizedBox(height: Dimens.space12),
          itemBuilder: (_, i) => ProductCard(product: products[i]),
        ),
      ),
      bottomNavigationBar: BottomAppBar(
        height: 64, // ad:fixed nav chrome (h-16)
        padding: EdgeInsets.zero,
        child: bottomBar,
      ),
    );
  }
}

class ProductCard extends StatelessWidget {
  const ProductCard({super.key, required this.product});
  final Product product;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.zero,
      elevation: 0, // ad:fixed no shadow in the design
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(Dimens.radius12)),
      child: Padding(
        padding: EdgeInsets.all(Dimens.space16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            AspectRatio(
              aspectRatio: 4 / 3,
              child: const ColoredBox(color: Colors.grey),
            ),
            Text(
              product.title,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: Dimens.text18,
                height: 28 / 18, // ad:fixed line-height ratio (text-lg)
              ),
            ),
          ],
        ),
      ),
    );
  }
}
