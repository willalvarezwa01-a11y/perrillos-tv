package com.perrillostv.app.ui.live

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.perrillostv.app.data.local.PreferencesManager
import com.perrillostv.app.data.model.Profile
import com.perrillostv.app.data.model.Session
import com.perrillostv.app.data.remote.XtreamUrls
import com.perrillostv.app.data.repository.LibraryRepository
import com.perrillostv.app.data.repository.XtreamRepository
import com.perrillostv.app.util.ContentFilters
import com.perrillostv.app.util.decodeEpgText
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class LiveChannelUi(
    val id: String,
    val num: String,
    val name: String,
    val icon: String?,
    val categoryId: String?,
    val favorite: Boolean = false
)

data class LiveCategoryUi(
    val id: String,
    val name: String
)

data class LiveUiState(
    val loading: Boolean = true,
    val error: Boolean = false,
    val channels: List<LiveChannelUi> = emptyList(),
    val categories: List<LiveCategoryUi> = emptyList(),
    val filter: String = LiveViewModel.FILTER_ALL,
    val selectedIndex: Int = 0,
    val epgTitle: String? = null,
    val epgRange: String? = null,
    val epgStart: Long? = null,
    val epgStop: Long? = null
) {
    val current: LiveChannelUi? get() = channels.getOrNull(selectedIndex)
}

class LiveViewModel(
    private val session: Session,
    private val profile: Profile,
    private val xtream: XtreamRepository,
    private val library: LibraryRepository,
    private val preferences: PreferencesManager,
    private val initialChannelId: String? = null
) : ViewModel() {

    companion object {
        const val FILTER_ALL = "all"
        const val FILTER_FAV = "fav"
    }

    private val _state = MutableStateFlow(LiveUiState())
    val state = _state.asStateFlow()

    private var allChannels: List<LiveChannelUi> = emptyList()
    private var allCategories: List<LiveCategoryUi> = emptyList()
    private var favoriteIds: Set<String> = emptySet()
    private var activeFilter: String = FILTER_ALL
    private var epgJob: Job? = null
    private val timeFormat = SimpleDateFormat("HH:mm", Locale.getDefault())

    init {
        load()
        viewModelScope.launch {
            library.favoriteIds(profile.id).collect { ids ->
                favoriteIds = ids
                    .filter { it.startsWith("live:") }
                    .map { it.removePrefix("live:") }
                    .toSet()
                if (allChannels.isNotEmpty()) rebuild(_state.value.current?.id)
            }
        }
    }

    fun load() {
        viewModelScope.launch {
            epgJob?.cancel()
            _state.update {
                it.copy(
                    loading = true,
                    error = false,
                    epgTitle = null,
                    epgRange = null,
                    epgStart = null,
                    epgStop = null
                )
            }
            val result = runCatching {
                coroutineScope {
                    val categories = async { xtream.liveCategories(session) }
                    val streams = async { xtream.liveStreams(session) }
                    categories.await() to streams.await()
                }
            }
            result.onSuccess { pair ->
                val categories = pair.first
                val streams = pair.second
                val filtered = ContentFilters.filterLive(streams, categories, profile.kids)
                allChannels = filtered.mapNotNull { stream ->
                    val id = stream.streamId?.trim()?.takeIf { it.isNotEmpty() }
                        ?: return@mapNotNull null
                    LiveChannelUi(
                        id = id,
                        num = stream.num?.trim().orEmpty(),
                        name = stream.displayName.ifBlank { "Canal ${stream.num.orEmpty()}".trim() },
                        icon = XtreamUrls.images(session.serverUrl, stream.streamIcon),
                        categoryId = stream.categoryId
                    )
                }
                allCategories = ContentFilters.allowedCategories(categories, profile.kids)
                    .mapNotNull { category ->
                        val id = category.categoryId ?: return@mapNotNull null
                        val name = category.displayName
                        if (name.isBlank()) return@mapNotNull null
                        LiveCategoryUi(id = id, name = name)
                    }
                    .filter { category -> filtered.any { it.categoryId == category.id } }
                activeFilter = FILTER_ALL
                _state.update { it.copy(loading = false, error = false, categories = allCategories) }
                val requested = initialChannelId?.takeIf { id ->
                    allChannels.any { it.id == id }
                }
                if (requested != null) {
                    preferences.setLastLiveChannel(profile.id, requested)
                }
                val lastId = requested ?: preferences.getLastLiveChannel(profile.id)
                rebuild(lastId)
            }.onFailure {
                _state.update {
                    it.copy(
                        loading = false,
                        error = true,
                        channels = emptyList(),
                        selectedIndex = 0
                    )
                }
            }
        }
    }

    fun select(channelId: String) {
        val index = _state.value.channels.indexOfFirst { it.id == channelId }
        if (index < 0) return
        _state.update { it.copy(selectedIndex = index) }
        viewModelScope.launch { preferences.setLastLiveChannel(profile.id, channelId) }
        _state.value.channels.getOrNull(index)?.let(::loadEpg)
    }

    fun next() = step(1)

    fun prev() = step(-1)

    private fun step(delta: Int) {
        val channels = _state.value.channels
        if (channels.isEmpty()) return
        val size = channels.size
        val nextIndex = ((_state.value.selectedIndex + delta) % size + size) % size
        select(channels[nextIndex].id)
    }

    fun setFilter(filter: String) {
        if (filter == activeFilter) return
        activeFilter = filter
        rebuild(_state.value.current?.id)
    }

    fun toggleFavorite() {
        val channel = _state.value.current ?: return
        viewModelScope.launch {
            library.toggleFavorite(
                profileId = profile.id,
                contentId = "live:${channel.id}",
                type = "live",
                name = channel.name,
                image = channel.icon
            )
        }
    }

    fun refreshEpg() {
        _state.value.current?.let(::loadEpg)
    }

    private fun rebuild(keepId: String?) {
        val visible = when (activeFilter) {
            FILTER_FAV -> allChannels.filter { favoriteIds.contains(it.id) }
            FILTER_ALL -> allChannels
            else -> allChannels.filter { it.categoryId == activeFilter }
        }.map { it.copy(favorite = favoriteIds.contains(it.id)) }

        val previousId = _state.value.current?.id
        val targetId = keepId ?: previousId
        val index = visible.indexOfFirst { it.id == targetId }.takeIf { it >= 0 } ?: 0
        _state.update {
            it.copy(
                channels = visible,
                selectedIndex = index,
                filter = activeFilter,
                categories = allCategories
            )
        }
        val channel = visible.getOrNull(index) ?: return
        if (channel.id != previousId) loadEpg(channel)
    }

    private fun loadEpg(channel: LiveChannelUi) {
        epgJob?.cancel()
        _state.update {
            it.copy(epgTitle = null, epgRange = null, epgStart = null, epgStop = null)
        }
        epgJob = viewModelScope.launch {
            val listings = xtream.shortEpg(session, channel.id, 2)
            if (_state.value.current?.id != channel.id) return@launch
            val listing = listings.firstOrNull { it.nowPlaying == "1" } ?: listings.firstOrNull()
                ?: return@launch
            val start = listing.startTimestamp?.toLongOrNull()
            val stop = listing.stopTimestamp?.toLongOrNull()
            val range = if (start != null && stop != null && stop > start) {
                "${timeFormat.format(Date(start * 1000))} – ${timeFormat.format(Date(stop * 1000))}"
            } else {
                null
            }
            _state.update {
                it.copy(
                    epgTitle = decodeEpgText(listing.title).orEmpty().ifBlank { null },
                    epgRange = range,
                    epgStart = start,
                    epgStop = stop
                )
            }
        }
    }
}
