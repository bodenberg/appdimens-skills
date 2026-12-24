import 'package:appdimens_flutter/appdimens.dart';
import 'package:flutter/material.dart';

import 'products.dart';

final products = List.generate(8, (i) => Product(title: 'Product with a long name $i', imageUrl: ''));

Widget app() => AppDimensApp(
      child: MaterialApp(home: ProductsScreen(products: products, bottomBar: const SizedBox())),
    );

void main() => runApp(app());
