package com.perrillostv.app.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.perrillostv.app.R
import com.perrillostv.app.ui.theme.Midnight
import com.perrillostv.app.ui.theme.Muted
import com.perrillostv.app.ui.theme.Teal

@Composable
fun AppLogo(
    modifier: Modifier = Modifier,
    compact: Boolean = false,
    markSize: Dp = if (compact) 40.dp else 52.dp
) {
    Row(modifier = modifier, verticalAlignment = Alignment.CenterVertically) {
        Image(
            painter = painterResource(R.mipmap.ic_launcher),
            contentDescription = "Perrillos TV",
            modifier = Modifier
                .size(markSize)
                .clip(RoundedCornerShape(markSize * 0.24f))
        )
        if (!compact) {
            Spacer(Modifier.width(10.dp))
            Column(verticalArrangement = Arrangement.Center) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = "Perrillos",
                        color = MaterialTheme.colorScheme.onBackground,
                        fontWeight = FontWeight.Black,
                        fontSize = 22.sp,
                        letterSpacing = (-0.5).sp
                    )
                    Spacer(Modifier.width(5.dp))
                    Box(
                        Modifier
                            .background(Teal, RoundedCornerShape(6.dp))
                            .padding(horizontal = 6.dp, vertical = 2.dp)
                    ) {
                        Text(
                            text = "TV",
                            color = Midnight,
                            fontWeight = FontWeight.Black,
                            fontSize = 12.sp
                        )
                    }
                }
                Text(
                    text = stringResource(R.string.brand_tagline),
                    color = Muted,
                    fontSize = 10.sp,
                    maxLines = 1
                )
            }
        }
    }
}
