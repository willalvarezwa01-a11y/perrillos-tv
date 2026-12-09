package com.perrillostv.app.ui.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.perrillostv.app.data.local.HistoryEntity
import com.perrillostv.app.data.model.Profile
import com.perrillostv.app.data.model.Session
import com.perrillostv.app.data.remote.XtreamUrls
import com.perrillostv.app.data.repository.LibraryRepository
import com.perrillostv.app.data.repository.XtreamRepository
import com.perrillostv.app.domain.model.HeroUi
import com.perrillostv.app.domain.model.MediaCard
import com.perrillostv.app.domain.model.MediaKind
import com.perrillostv.app.domain.toCard
import com.perrillostv.app.util.ContentFilters
import com.perrillostv.app.util.addedEpoch
import com.perrillostv.app.util.ratingText
import com.perrillostv.app.util.yearOf
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class HomeUiState(
    val loading: Boolean = true,
    val error: Boolean = false,
    val hero: HeroUi? = null,
    val recent: List<MediaCard> = emptyList(),
    val topMovies: List<MediaCard> = emptyList(),
    val topSeries: List<MediaCard> = emptyList(),
    val continueWatching: List<HistoryEntity> = emptyList()
)

class HomeViewModel(
    private val session: Session,
    private val profile: Profile,
    private val xtream: XtreamRepository,
    private val library: LibraryRepository
) : ViewModel() {

    private val _state = MutableStateFlow(HomeUiState())
    val state = _state.asStateFlow()

    init {
        load()
        viewModelScope.launch {
            library.history(profile.id).collect { entries ->
                val visible = entries
                    .filter { it.type == "movie" || it.type == "episode" }
                    .filter { it.positionMs > 0L }
                    .filter { it.durationMs <= 0L || it.progress < 0.97f }
                    .take(12)
                _state.update { it.copy(continueWatching = visible) }
            }
        }
    }

    fun load() {
        viewModelScope.launch {
            _state.update { it.copy(loading = true, error = false) }
            try {
                val snapshot = coroutineScope {
                    val vodCategories = async { xtream.vodCategories(session) }
                    val vodStreams = async { xtream.vodStreams(session) }
                    val seriesCategories = async { xtream.seriesCategories(session) }
                    val seriesList = async { xtream.seriesList(session) }
                    Snapshot(
                        vodCategories = vodCategories.await(),
                        vodStreams = vodStreams.await(),
                        seriesCategories = seriesCategories.await(),
                        seriesList = seriesList.await()
                    )
                }

                val movies = ContentFilters.filterVod(
                    snapshot.vodStreams, snapshot.vodCategories, profile.kids
                )
                val series = ContentFilters.filterSeries(
                    snapshot.seriesList, snapshot.seriesCategories, profile.kids
                )

                val movieCards = movies.mapNotNull { it.toCard(session.serverUrl) }
                val seriesCards = series.mapNotNull { it.toCard(session.serverUrl) }

                val recent = (movieCards + seriesCards)
                    .sortedByDescending { it.added }
                    .take(24)
                val topMovies = movieCards
                    .sortedByDescending { it.rating?.toDoubleOrNull() ?: 0.0 }
                    .take(24)
                val topSeries = seriesCards
                    .sortedByDescending { it.rating?.toDoubleOrNull() ?: 0.0 }
                    .take(24)

                val hero = buildHero(movies, series)

                _state.update {
                    it.copy(
                        loading = false,
                        error = false,
                        hero = hero,
                        recent = recent,
                        topMovies = topMovies,
                        topSeries = topSeries
                    )
                }

                if (hero?.kind == MediaKind.MOVIE) {
                    val enriched = enrichMovieHero(hero)
                    if (enriched != null) {
                        _state.update { current ->
                            if (current.hero?.id == hero.id) {
                                current.copy(hero = enriched)
                            } else {
                                current
                            }
                        }
                    }
                }
            } catch (t: Throwable) {
                _state.update { it.copy(loading = false, error = true) }
            }
        }
    }

    private fun buildHero(
        movies: List<com.perrillostv.app.data.model.VodStreamDto>,
        series: List<com.perrillostv.app.data.model.SeriesDto>
    ): HeroUi? {
        val newestMovie = movies.maxByOrNull { addedEpoch(it.added) }
        if (newestMovie?.streamId != null) {
            val image = XtreamUrls.images(session.serverUrl, newestMovie.streamIcon)
            return HeroUi(
                id = newestMovie.streamId,
                kind = MediaKind.MOVIE,
                title = newestMovie.displayName,
                image = image,
                backdrop = image,
                rating = ratingText(newestMovie.rating),
                year = null,
                plot = null,
                playableUrl = XtreamUrls.movie(
                    session,
                    newestMovie.streamId,
                    newestMovie.containerExtension
                )
            )
        }

        val newestSeries = series.maxByOrNull { addedEpoch(it.releaseDate) } ?: series.firstOrNull()
        if (newestSeries?.seriesId != null) {
            val cover = XtreamUrls.images(session.serverUrl, newestSeries.cover)
            return HeroUi(
                id = newestSeries.seriesId,
                kind = MediaKind.SERIES,
                title = newestSeries.displayName,
                image = cover,
                backdrop = XtreamUrls.images(
                    session.serverUrl,
                    newestSeries.backdropPath?.firstOrNull()
                ) ?: cover,
                rating = ratingText(newestSeries.rating),
                year = yearOf(newestSeries.releaseDate),
                plot = newestSeries.plot,
                playableUrl = null
            )
        }
        return null
    }

    private suspend fun enrichMovieHero(hero: HeroUi): HeroUi? {
        val info = runCatching { xtream.vodInfo(session, hero.id) }.getOrNull() ?: return null
        val meta = info.info ?: return null
        val backdrop = XtreamUrls.images(
            session.serverUrl,
            meta.backdropPath?.firstOrNull() ?: meta.movieImage
        )
        return hero.copy(
            backdrop = backdrop ?: hero.backdrop,
            rating = ratingText(meta.rating) ?: hero.rating,
            year = yearOf(meta.releaseDate ?: meta.releaseDateAlt) ?: hero.year,
            plot = meta.plot
        )
    }

    private data class Snapshot(
        val vodCategories: List<com.perrillostv.app.data.model.CategoryDto>,
        val vodStreams: List<com.perrillostv.app.data.model.VodStreamDto>,
        val seriesCategories: List<com.perrillostv.app.data.model.CategoryDto>,
        val seriesList: List<com.perrillostv.app.data.model.SeriesDto>
    )
}
