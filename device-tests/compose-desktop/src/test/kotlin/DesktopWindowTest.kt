import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
import androidx.compose.ui.window.rememberWindowState
import com.appdimens.kmp.compose.DimenPhysicalUnits.mm
import com.appdimens.kmp.compose.auto.asdp
import com.appdimens.kmp.compose.fluid.fsdp
import com.appdimens.kmp.compose.hdp
import com.appdimens.kmp.compose.power.pwsdp
import com.appdimens.kmp.compose.sdp
import com.appdimens.kmp.compose.ssp
import com.appdimens.kmp.core.AppDimensProvider
import kotlinx.coroutines.delay
import kotlin.test.Test
import kotlin.test.assertTrue

/** Records real sizes in real windows; device-tests/check.mjs compares them with the kit. */
class DesktopWindowTest {
    @Test fun tokensFollowTheWindow() {
        val rows = mutableListOf<String>()
        for ((w, h) in listOf(1280 to 800, 480 to 700)) application(exitProcessOnExit = false) {
            Window(::exitApplication, rememberWindowState(size = DpSize(w.dp, h.dp)), undecorated = true) {
                AppDimensProvider {
                    val px = LocalWindowInfo.current.containerSize
                    val density = LocalDensity.current.density
                    val tokens = mapOf(
                        "sdp" to 16.sdp.value, "hdp" to 16.hdp.value, "asdp" to 16.asdp.value, "fsdp" to 16.fsdp.value,
                        "pwsdp" to 16.pwsdp.value, "ssp" to 16.ssp.value,
                    )
                    var box = 0f
                    Box(Modifier.size(20.asdp).onSizeChanged { box = it.width / density })
                    Box(Modifier.size(10f.mm.dp))
                    LaunchedEffect(px) {
                        delay(1500)
                        val at = """"platform":"compose-desktop","w":${(px.width / density).toInt()},"h":${(px.height / density).toInt()}"""
                        tokens.forEach { (t, v) -> rows += """ADRESULT {$at,"token":"$t","base":16,"value":$v}""" }
                        rows += """ADRESULT {$at,"token":"asdp","base":20,"value":$box,"tol":1}"""
                        exitApplication()
                    }
                }
            }
        }
        rows.forEach(::println)
        assertTrue(rows.isNotEmpty())
    }
}
