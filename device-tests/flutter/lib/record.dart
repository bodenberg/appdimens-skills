import 'dart:convert';

import 'package:appdimens_auto/appdimens_auto.dart';
import 'package:appdimens_density/appdimens_density.dart';
import 'package:appdimens_diagonal/appdimens_diagonal.dart';
import 'package:appdimens_fill/appdimens_fill.dart';
import 'package:appdimens_fit/appdimens_fit.dart';
import 'package:appdimens_fluid/appdimens_fluid.dart';
import 'package:appdimens_flutter/appdimens.dart';
import 'package:appdimens_interpolated/appdimens_interpolated.dart';
import 'package:appdimens_logarithmic/appdimens_logarithmic.dart';
import 'package:appdimens_percent/appdimens_percent.dart';
import 'package:appdimens_perimeter/appdimens_perimeter.dart';
import 'package:appdimens_power/appdimens_power.dart';
import 'package:flutter/widgets.dart';

/// Records real sizes; device-tests/check.mjs compares them with the kit.
void emit(BuildContext context, String platform, Map<String, Object> fields) {
  final m = MediaQuery.of(context);
  // ignore: avoid_print
  print('ADRESULT ${jsonEncode({
        'platform': platform,
        'w': m.size.width,
        'h': m.size.height,
        'dpi': m.devicePixelRatio * 160,
        ...fields,
      })}');
}

Map<String, double> tokens() => {
      'sdp': 16.sdp, 'hdp': 16.hdp, 'wdp': 16.wdp, 'sdpa': 16.sdpa, 'asdp': 16.asdp, 'ahdp': 16.ahdp, 'asdpa': 16.asdpa, //
      'fsdp': 16.fsdp, 'psdp': 16.psdp, 'pwsdp': 16.pwsdp, 'isdp': 16.isdp, 'logsdp': 16.logsdp, 'dgsdp': 16.dgsdp,
      'prsdp': 16.prsdp, 'ftsdp': 16.ftsdp, 'flsdp': 16.flsdp, 'dsdp': 16.dsdp, 'ssp': 16.ssp, 'assp': 16.assp,
    };
