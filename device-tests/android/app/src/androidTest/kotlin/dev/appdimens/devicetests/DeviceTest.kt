package dev.appdimens.devicetests

import android.content.res.Configuration
import android.util.Log
import android.util.TypedValue
import android.view.LayoutInflater
import android.view.View
import android.widget.FrameLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.painter.ColorPainter
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.width
import androidx.compose.ui.unit.height
import com.appdimens.dynamic.compose.*
import com.appdimens.dynamic.compose.auto.*
import com.appdimens.dynamic.compose.density.dsdp
import com.appdimens.dynamic.compose.diagonal.dgsdp
import com.appdimens.dynamic.compose.fill.flsdp
import com.appdimens.dynamic.compose.fit.ftsdp
import com.appdimens.dynamic.compose.fluid.*
import com.appdimens.dynamic.compose.interpolated.isdp
import com.appdimens.dynamic.compose.logarithmic.logsdp
import com.appdimens.dynamic.compose.percent.psdp
import com.appdimens.dynamic.compose.perimeter.prsdp
import com.appdimens.dynamic.compose.power.pwsdp
import com.appdimens.dynamic.code.units.DimenPhysicalUnits
import org.json.JSONObject
import org.junit.Rule
import org.junit.Test

/** Records real sizes; device-tests/check.mjs compares them with the kit. */
class DeviceTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()

    private val config: Configuration get() = rule.activity.resources.configuration

    private fun emit(vararg pairs: Pair<String, Any>) {
        val o = JSONObject(mapOf("platform" to "android", "w" to config.screenWidthDp, "h" to config.screenHeightDp, "dpi" to config.densityDpi, *pairs))
        Log.i("ADRESULT", o.toString())
    }

    @Test fun composeTokens() {
        val dp = linkedMapOf<String, Dp>()
        val sp = linkedMapOf<String, TextUnit>()
        rule.setContent {
            dp += mapOf(
                "sdp" to 16.sdp, "hdp" to 16.hdp, "wdp" to 16.wdp, "sdpa" to 16.sdpa,
                "asdp" to 16.asdp, "ahdp" to 16.ahdp, "asdpa" to 16.asdpa, "fsdp" to 16.fsdp, "psdp" to 16.psdp,
                "pwsdp" to 16.pwsdp, "isdp" to 16.isdp, "logsdp" to 16.logsdp, "dgsdp" to 16.dgsdp, "prsdp" to 16.prsdp,
                "ftsdp" to 16.ftsdp, "flsdp" to 16.flsdp, "dsdp" to 16.dsdp,
            )
            sp += mapOf("ssp" to 16.ssp, "assp" to 16.assp, "fssp" to 16.fssp)
        }
        rule.waitForIdle()
        for ((t, v) in dp) emit("token" to t, "base" to 16, "value" to v.value)
        for ((t, v) in sp) emit("token" to t, "base" to 16, "value" to v.value)
    }

    @Test fun xmlResources() {
        val dm = rule.activity.resources.displayMetrics
        for ((name, id) in mapOf(
            "sdp" to com.appdimens.sdps.R.dimen._16sdp, "hdp" to com.appdimens.sdps.R.dimen._16hdp, "wdp" to com.appdimens.sdps.R.dimen._16wdp,
        )) emit("xml" to name, "base" to 16, "value" to rule.activity.resources.getDimension(id) / dm.density)
    }

    /** Eval c04: XML list item designed on 360 × 800 (integers: up to 0.6 dp of rounding). */
    @Test fun xmlListItem() {
        if (config.smallestScreenWidthDp != 360) return
        val density = rule.activity.resources.displayMetrics.density
        rule.runOnUiThread {
            val row = LayoutInflater.from(rule.activity).inflate(R.layout.item_list, FrameLayout(rule.activity), false)
            row.measure(View.MeasureSpec.makeMeasureSpec((360 * density).toInt(), View.MeasureSpec.EXACTLY), View.MeasureSpec.UNSPECIFIED)
            row.layout(0, 0, row.measuredWidth, row.measuredHeight)
            val avatar = row.findViewById<View>(R.id.avatar)
            fun size(name: String, design: Number, px: Number) = emit("screen" to "c04 list item", "name" to name, "design" to design, "value" to px.toFloat() / density, "tol" to 0.7)
            size("padding", 16, row.paddingLeft)
            size("avatar", 40, avatar.width)
            size("row height", 72, row.height)
            size("title", 16, row.findViewById<TextView>(R.id.title).textSize)
            size("subtitle", 14, row.findViewById<TextView>(R.id.subtitle).textSize)
        }
    }

    /** Eval c01: Compose grid designed on 360 × 800. On other screens it only has to render. */
    @Test fun composeGrid() {
        val products = List(6) { Product("$it", "Product with a long name $it", "R$ 10", ColorPainter(Color.Gray)) }
        rule.setContent { HomeScreen(products) }
        rule.waitForIdle()
        val cards = rule.onAllNodesWithTag("card", useUnmergedTree = true)
        val a = cards[0].getUnclippedBoundsInRoot()
        val b = cards[1].getUnclippedBoundsInRoot()
        val image = rule.onAllNodesWithTag("image", useUnmergedTree = true)[0].getUnclippedBoundsInRoot()
        val divider = rule.onAllNodesWithTag("divider", useUnmergedTree = true)[0].getUnclippedBoundsInRoot()
        val results = mutableListOf<TextLayoutResult>()
        rule.onAllNodesWithTag("title", useUnmergedTree = true)[0].performSemanticsAction(SemanticsActions.GetTextLayoutResult) { it(results) }
        fun size(name: String, design: Number, value: Dp, tol: Double = 0.35) = emit("screen" to "c01 grid", "name" to name, "design" to design, "value" to value.value, "tol" to tol)
        size("image ratio × 100", 133.33, Dp(image.width / image.height * 100), 1.0)
        size("divider", 1, divider.height)
        if (config.smallestScreenWidthDp != 360) return
        size("screen padding", 16, a.left)
        size("column gap", 12, b.left - a.right)
        size("card width (2 columns)", 158, a.width)
        size("card padding", 12, image.left - a.left)
        size("title font", 16, Dp(results[0].layoutInput.style.fontSize.value))
    }

    /** Eval c25: theme from Figma variables, Phone 411 × 914 and Tablet 800 × 1280 modes. */
    @Test fun composeTheme() {
        lateinit var values: List<Dp>
        rule.setContent { values = theme() }
        rule.waitForIdle()
        val design = when (config.smallestScreenWidthDp) { 411 -> listOf(16, 12, 1); 800 -> listOf(22, 12, 1); else -> return }
        listOf("space/md", "radius/card", "border/hairline").forEachIndexed { i, n ->
            emit("screen" to "c25 theme", "name" to n, "design" to design[i], "value" to values[i].value, "tol" to 0.1)
        }
    }

    @Composable private fun theme() = listOf(AppDimensTheme.spaceMd, AppDimensTheme.radiusCard, AppDimensTheme.borderHairline)

    /** Physical units, and the Views API, which returns px. */
    @Test fun unitsAndViews() {
        val dm = rule.activity.resources.displayMetrics
        val viewPx = com.appdimens.dynamic.code.DimenSdp.sdp(rule.activity, 16)
        emit("token" to "sdp", "base" to 16, "value" to viewPx / dm.density, "tol" to 0.5)
        var mm = 0f
        rule.setContent { mm = with(LocalDensity.current) { Dp(DimenPhysicalUnits.toDpFromMm(10f, rule.activity.resources)).toPx() } }
        rule.waitForIdle()
        emit("screen" to "units", "name" to "10 mm in px", "design" to TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_MM, 10f, dm), "value" to mm, "tol" to 1)
    }
}
