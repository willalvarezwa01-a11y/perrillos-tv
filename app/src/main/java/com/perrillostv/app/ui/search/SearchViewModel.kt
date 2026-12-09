package com.perrillostv.app.ui.search

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.perrillostv.app.data.model.CategoryDto
import com.perrillostv.app.data.model.LiveStreamDto
import com.perrillostv.app.data.model.Profile
import com.perrillostv.app.data.model.SeriesDto
import com.perrillostv.app.data.model.Session
import com.perrillostv.app.data.model.VodStreamDto
import com.perrillostv.app.data.remote.XtreamUrls
import com.perrillostv.app.data.repository.XtreamRepository
import com.perrillostv.app.domain.model.MediaCard
import com.perrillostv.app.domain.toCard
import com.perrillostv.app.util.ContentFilters
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.text.Normalizer
import java.util.Locale

data class SearchChannelUi(
    val id: String,
    val num: String,
    val name: String,
    val icon: String?
)

data class SearchUiState(
    val loading: Boolean = true,
    val error: Boolean = false,
    val query: String = "",
    val movies: List<MediaCard> = emptyList(),
    val series: List<MediaCard> = emptyList(),
    val channels: List<SearchChannelUi> = emptyList()
)

class SearchViewModel(
    private val session: Session,
    private val profile: Profile,
    private val xtream: XtreamRepository
) : ViewModel() {

    private val _state = MutableStateFlow(SearchUiState())
    val state = _state.asStateFlow()

    private var movieIndex: List<IndexedCard> = emptyList()
    private var seriesIndex: List<IndexedCard> = emptyList()
    private var channelIndex: List<IndexedChannel> = emptyList()
    private var searchJob: Job? = null

    init {
        load()
    }

    fun load() {
        viewModelScope.launch {
            _state.update { it.copy(loading = true, error = false) }
            val result = runCatching {
                coroutineScope {
                    val vodCategories = async { xtream.vodCategories(session) }
                    val vod = async { xtream.vodStreams(session) }
                    val seriesCategories = async { xtream.seriesCategories(session) }
                    val series = async { xtream.seriesList(session) }
                    val liveCategories = async { xtream.liveCategories(session) }
                    val live = async { xtream.liveStreams(session) }
                    SearchData(
                        vodCategories.await(),
                        vod.await(),
                        seriesCategories.await(),
                        series.await(),
                        liveCategories.await(),
                        live.await()
                    )
                }
            }
            result.onSuccess { data ->
                val index = withContext(Dispatchers.Default) { buildIndex(data) }
                movieIndex = index.first
                seriesIndex = index.second
                channelIndex = index.third
                _state.update { it.copy(loading = false, error = false) }
                runSearch(_state.value.query)
            }.onFailure {
                _state.update { it.copy(loading = false, error = true) }
            }
        }
    }

    fun onQueryChange(value: String) {
        _state.update { it.copy(query = value) }
        searchJob?.cancel()
        searchJob = viewModelScope.launch {
            delay(180)
            runSearch(value)
        }
    }

    private suspend fun runSearch(raw: String) {
        val query = normalize(raw)
        if (query.isBlank()) {
            _state.update { it.copy(movies = emptyList(), series = emptyList(), channels = emptyList()) }
            return
        }
        val movies = withContext(Dispatchers.Default) {
            movieIndex.filter { it.haystack.contains(query) }.take(30).map { it.card }
        }
        val series = withContext(Dispatchers.Default) {
            seriesIndex.filter { it.haystack.contains(query) }.take(30).map { it.card }
        }
        val channels = withContext(Dispatchers.Default) {
            channelIndex.filter { it.haystack.contains(query) }.take(24).map { it.channel }
        }
        if (normalize(_state.value.query) != query) return
        _state.update { it.copy(movies = movies, series = series, channels = channels) }
    }

    private fun buildIndex(
        data: SearchData
    ): Triple<List<IndexedCard>, List<IndexedCard>, List<IndexedChannel>> {
        val vodNames = data.vodCategories.associate { it.categoryId.orEmpty() to it.displayName }
        val movies = ContentFilters.filterVod(data.vod, data.vodCategories, profile.kids)
            .mapNotNull { it.toCard(session.serverUrl) }
            .map { card ->
                IndexedCard(card, normalize("${card.title} ${vodNames[card.categoryId].orEmpty()}"))
            }

        val seriesNames = data.seriesCategories.associate { it.categoryId.orEmpty() to it.displayName }
        val series = ContentFilters.filterSeries(data.series, data.seriesCategories, profile.kids)
            .mapNotNull { it.toCard(session.serverUrl) }
            .map { card ->
                IndexedCard(card, normalize("${card.title} ${seriesNames[card.categoryId].orEmpty()}"))
            }

        val channels = ContentFilters.filterLive(data.live, data.liveCategories, profile.kids)
            .mapNotNull { stream ->
                val id = stream.streamId?.trim()?.takeIf { it.isNotEmpty() } ?: return@mapNotNull null
                SearchChannelUi(
                    id = id,
                    num = stream.num?.trim().orEmpty(),
                    name = stream.displayName.ifBlank { "Canal ${stream.num.orEmpty()}".trim() },
                    icon = XtreamUrls.images(session.serverUrl, stream.streamIcon)
                )
            }
            .map { channel ->
                IndexedChannel(channel, normalize("${channel.name} ${channel.num}"))
            }

        return Triple(movies, series, channels)
    }

    private fun normalize(value: String): String {
        if (value.isBlank()) return ""
        val decomposed = Normalizer.normalize(value.lowercase(Locale.ROOT), Normalizer.Form.NFD)
        return decomposed.replace(Regex("\\p{Mn}+"), "")
    }

    private data class IndexedCard(val card: MediaCard, val haystack: String)
    private data class IndexedChannel(val channel: SearchChannelUi, val haystack: String)
    private data class SearchData(
        val vodCategories: List<CategoryDto>,
        val vod: List<VodStreamDto>,
        val seriesCategories: List<CategoryDto>,
        val series: List<SeriesDto>,
        val liveCategories: List<CategoryDto>,
        val live: List<LiveStreamDto>
    )
}
