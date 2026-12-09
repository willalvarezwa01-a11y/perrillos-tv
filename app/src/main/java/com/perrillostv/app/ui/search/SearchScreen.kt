package com.perrillostv.app.ui.search

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.perrillostv.app.R
import com.perrillostv.app.core.ServiceLocator
import com.perrillostv.app.data.model.Profile
import com.perrillostv.app.data.model.Session
import com.perrillostv.app.ui.components.ErrorPane
import com.perrillostv.app.ui.components.FocusableCard
import com.perrillostv.app.ui.components.LoadingPane
import com.perrillostv.app.ui.components.PosterRow
import com.perrillostv.app.ui.components.RemoteImage
import com.perrillostv.app.ui.components.SectionHeader
import com.perrillostv.app.ui.theme.Coral

@Composable
fun SearchScreen(
    session: Session,
    profile: Profile,
    onOpenMovie: (String) -> Unit,
    onOpenSeries: (String) -> Unit,
    onOpenLive: (String) -> Unit
) {
    val viewModel: SearchViewModel = viewModel(
        key = "search_${profile.id}",
        factory = viewModelFactory {
            initializer {
                SearchViewModel(
                    session = session,
                    profile = profile,
                    xtream = ServiceLocator.xtream
                )
            }
        }
    )
    val state by viewModel.state.collectAsStateWithLifecycle()
    val inputFocus = remember { FocusRequester() }
    LaunchedEffect(Unit) { runCatching { inputFocus.requestFocus() } }

    Column(Modifier.fillMaxSize()) {
        Text(
            text = stringResource(R.string.search_title),
            style = MaterialTheme.typography.displaySmall,
            fontWeight = FontWeight.Black,
            color = MaterialTheme.colorScheme.onBackground,
            modifier = Modifier.padding(start = 32.dp, top = 24.dp, bottom = 12.dp)
        )
        OutlinedTextField(
            value = state.query,
            onValueChange = viewModel::onQueryChange,
            placeholder = { Text(stringResource(R.string.search_hint)) },
            leadingIcon = {
                Icon(Icons.Rounded.Search, contentDescription = null, tint = Coral)
            },
            trailingIcon = {
                if (state.query.isNotEmpty()) {
                    IconButton(onClick = { viewModel.onQueryChange("") }) {
                        Icon(
                            Icons.Rounded.Close,
                            contentDescription = stringResource(R.string.action_back),
                            tint = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            },
            singleLine = true,
            shape = RoundedCornerShape(50),
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            colors = OutlinedTextFieldDefaults.colors(
                focusedBorderColor = Coral,
                unfocusedBorderColor = MaterialTheme.colorScheme.outline.copy(alpha = 0.4f),
                cursorColor = Coral
            ),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 32.dp)
                .focusRequester(inputFocus)
        )
        Spacer(Modifier.height(6.dp))

        when {
            state.loading -> LoadingPane()
            state.error -> ErrorPane(
                message = stringResource(R.string.error_generic),
                onRetry = viewModel::load
            )
            else -> LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(bottom = 40.dp)
            ) {
                if (state.channels.isNotEmpty()) {
                    item(key = "channels_header") {
                        SectionHeader(stringResource(R.string.search_channels))
                    }
                    items(state.channels, key = { "ch_${it.id}" }) { channel ->
                        ChannelResultRow(
                            channel = channel,
                            modifier = Modifier.padding(horizontal = 32.dp, vertical = 4.dp),
                            onClick = { onOpenLive(channel.id) }
                        )
                    }
                    item(key = "channels_gap") { Spacer(Modifier.height(10.dp)) }
                }

                if (state.movies.isNotEmpty()) {
                    item(key = "movies") {
                        PosterRow(
                            title = stringResource(R.string.search_movies),
                            items = state.movies,
                            onClick = { onOpenMovie(it.id) }
                        )
                    }
                }

                if (state.series.isNotEmpty()) {
                    item(key = "series") {
                        PosterRow(
                            title = stringResource(R.string.search_series),
                            items = state.series,
                            onClick = { onOpenSeries(it.id) }
                        )
                    }
                }

                val nothingFound = state.query.isNotBlank() &&
                    state.movies.isEmpty() && state.series.isEmpty() && state.channels.isEmpty()
                when {
                    nothingFound -> item(key = "empty") {
                        SearchEmptyPane(stringResource(R.string.search_no_results, state.query))
                    }
                    state.query.isBlank() -> item(key = "idle") {
                        SearchEmptyPane(stringResource(R.string.search_idle))
                    }
                }
            }
        }
    }
}

@Composable
private fun ChannelResultRow(
    channel: SearchChannelUi,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    FocusableCard(
        onClick = onClick,
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        focusedScale = 1.01f
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(16.dp))
                .padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            RemoteImage(
                url = channel.icon,
                fallbackText = channel.name,
                modifier = Modifier
                    .size(46.dp)
                    .clip(RoundedCornerShape(10.dp))
            )
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                Text(
                    text = channel.name,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                if (channel.num.isNotBlank()) {
                    Text(
                        text = "#${channel.num}",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
            Text(
                text = stringResource(R.string.action_play),
                color = Coral,
                fontWeight = FontWeight.Bold,
                style = MaterialTheme.typography.labelLarge
            )
        }
    }
}

@Composable
private fun SearchEmptyPane(text: String) {
    Box(
        Modifier
            .fillMaxWidth()
            .padding(horizontal = 32.dp, vertical = 48.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = text,
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}
