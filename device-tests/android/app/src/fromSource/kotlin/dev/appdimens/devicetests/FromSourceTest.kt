package dev.appdimens.devicetests

import android.util.Log
import androidx.activity.ComponentActivity
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.painter.ColorPainter
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.width
import com.appdimens.dynamic.code.custom.loadAsset
import com.appdimens.dynamic.custom.ScalingStrategies
import com.appdimens.games.auto.*
import com.appdimens.games.code.*
import com.appdimens.games.core.GameScreen
import com.appdimens.games.fill.*
import com.appdimens.games.fit.*
import com.appdimens.games.world.WorldScale
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** Modules that aren't on Maven Central yet, built from the libraries' source: custom strategies and games. */
class FromSourceTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    private fun emit(vararg pairs: Pair<String, Any>) {
        val c = rule.activity.resources.configuration
        val o = JSONObject(mapOf("platform" to "android-source", "w" to c.screenWidthDp, "h" to c.screenHeightDp, "dpi" to c.densityDpi, *pairs))
        Log.i("ADRESULT", o.toString())
    }

    @Test fun customStrategy() {
        ScalingStrategies.loadAsset(rule.activity, "appdimens-strategies.json")
        rule.setContent { ProfileHeader(ColorPainter(Color.Gray), "Name", "Subtitle") }
        rule.waitForIdle()
        val avatar = rule.onNodeWithTag("avatar", useUnmergedTree = true).getUnclippedBoundsInRoot()
        val texts = rule.onNodeWithTag("texts", useUnmergedTree = true).getUnclippedBoundsInRoot()
        for ((base, value) in listOf(43.17 to avatar.width, 14.39 to avatar.left, 10.79 to (texts.left - avatar.right)))
            emit("custom" to "brand", "base" to base, "value" to value.value, "tol" to 0.6)
    }

    /** The Kotlin snippet of the games skill. */
    @Test fun games() {
        val context = rule.activity
        val m = GameScreen.updateFromContext(context)
        val density = context.resources.displayMetrics.density
        for ((token, px) in listOf("sdp" to 40.sdp(context), "asdp" to 40.asdpPx(context), "ftsdp" to 40.ftsdpPx(context), "flsdp" to 40.flsdpPx(context)))
            emit("token" to token, "base" to 40, "value" to px / density)
        val w = m.screenWidthDp * m.density
        val h = m.screenHeightDp * m.density
        assertEquals(minOf(w / 1080f, h / 1920f), WorldScale.fitPx(m, 1080f, 1920f), 0.01f)
        assertEquals(maxOf(w / 1080f, h / 1920f), WorldScale.fillPx(m, 1080f, 1920f), 0.01f)
    }
}
