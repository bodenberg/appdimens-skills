package dev.appdimens.devicetests

// Eval case c25 (tokens-tablet-mode), written by an agent.
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.appdimens.dynamic.compose.auto.asdp

object AppDimensTheme {
    /** space/md */
    val spaceMd: Dp @Composable get() = 11.68.asdp

    /** radius/card */
    val radiusCard: Dp
        @Composable get() =
            if (LocalConfiguration.current.smallestScreenWidthDp >= 600) 6.35.asdp else 8.76.asdp

    /** border/hairline */
    val borderHairline: Dp = 1.dp // ad:fixed hairline
}
