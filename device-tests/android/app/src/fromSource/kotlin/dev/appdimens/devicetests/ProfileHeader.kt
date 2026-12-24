package dev.appdimens.devicetests

// Eval case c19 (custom-strategy-declared), written by an agent; the test loads the JSON and the tags were added.
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import com.appdimens.dynamic.compose.custom.cdp
import com.appdimens.dynamic.compose.custom.csp
import com.appdimens.dynamic.custom.ScalingStrategies

private val Brand by lazy { ScalingStrategies.getOrThrow("brand") }

@Composable
fun ProfileHeader(
    avatar: Painter,
    name: String,
    subtitle: String,
    modifier: Modifier = Modifier,
) {
    val nameSize = 17.99.csp(Brand)      // 20 on base screen
    val subtitleSize = 14.39.csp(Brand)  // 16 on base screen

    Row(
        modifier = modifier.fillMaxWidth().padding(14.39.cdp(Brand)), // 16
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.79.cdp(Brand)), // 12
    ) {
        Image(
            painter = avatar,
            contentDescription = null, // decorative: the name is next to it
            contentScale = ContentScale.Crop,
            modifier = Modifier.testTag("avatar").size(43.17.cdp(Brand)).clip(CircleShape), // 48
        )
        Column(Modifier.testTag("texts").weight(1f)) {
            Text(
                name,
                style = MaterialTheme.typography.titleLarge,
                fontSize = nameSize,
                lineHeight = nameSize * 1.3f,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                subtitle,
                style = MaterialTheme.typography.bodyLarge,
                fontSize = subtitleSize,
                lineHeight = subtitleSize * 1.4f,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}
