package dev.appdimens.devicetests

// Eval case c01 (grid-from-repeated-cards), written by an agent; only the test tags were added.
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import com.appdimens.dynamic.compose.auto.asdp
import com.appdimens.dynamic.compose.auto.assp

data class Product(val id: String, val title: String, val price: String, val image: Painter)

@Composable
fun HomeScreen(products: List<Product>, modifier: Modifier = Modifier) {
    LazyVerticalGrid(
        columns = GridCells.Adaptive(minSize = 131.5.asdp),
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(13.33.asdp),
        horizontalArrangement = Arrangement.spacedBy(10.asdp),
        verticalArrangement = Arrangement.spacedBy(10.asdp),
    ) {
        items(products, key = { it.id }) { ProductCard(it) }
    }
}

@Composable
fun ProductCard(product: Product, modifier: Modifier = Modifier) {
    Card(modifier = modifier.testTag("card").fillMaxWidth(), shape = RoundedCornerShape(6.67.asdp)) {
        Column(Modifier.padding(10.asdp)) {
            Image(
                painter = product.image,
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier.testTag("image").fillMaxWidth().aspectRatio(4f / 3f),
            )
            Text(
                text = product.title,
                modifier = Modifier.testTag("title"),
                fontSize = 13.33.assp,
                lineHeight = 1.5.em,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
            Text(text = product.price, fontSize = 11.67.assp)
            HorizontalDivider(Modifier.testTag("divider"), thickness = 1.dp) // ad:fixed hairline
        }
    }
}
