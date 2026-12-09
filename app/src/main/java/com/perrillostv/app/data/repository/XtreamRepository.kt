package com.perrillostv.app.data.repository

import com.google.gson.GsonBuilder
import com.google.gson.reflect.TypeToken
import com.perrillostv.app.data.model.AuthResult
import com.perrillostv.app.data.model.CategoryDto
import com.perrillostv.app.data.model.EpgListingDto
import com.perrillostv.app.data.model.LiveStreamDto
import com.perrillostv.app.data.model.SeasonDto
import com.perrillostv.app.data.model.SeriesDto
import com.perrillostv.app.data.model.SeriesInfoResponse
import com.perrillostv.app.data.model.Session
import com.perrillostv.app.data.model.VodInfoResponse
import com.perrillostv.app.data.model.VodStreamDto
import com.perrillostv.app.data.remote.ApiFactory
import com.perrillostv.app.data.remote.XtreamApiService
import com.perrillostv.app.data.remote.XtreamUrls
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.lang.reflect.Type
import java.util.concurrent.ConcurrentHashMap

/**
 * Caché de dos niveles: memoria (sesión) y disco (entre arranques).
 * El disco evita volver a descargar y parsear megabytes de JSON en cada
 * apertura del catálogo; si el archivo tiene más de [LIST_FRESH_MS] se
 * refresca en segundo plano sin bloquear la UI.
 */
class XtreamRepository(private val cacheDir: File? = null) {

    private val clients = ConcurrentHashMap<String, XtreamApiService>()
    private val cache = ConcurrentHashMap<String, Any>()
    private val gson = GsonBuilder().setLenient().create()
    private val refreshScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private fun service(serverUrl: String): XtreamApiService =
        clients.getOrPut(serverUrl) { ApiFactory.create(serverUrl) }

    private fun cacheKey(session: Session, name: String): String =
        "${session.serverUrl}|${session.username}|$name"

    @Suppress("UNCHECKED_CAST")
    private fun <T : Any> cached(key: String): T? = cache[key] as? T

    private fun cacheFile(key: String): File? {
        val dir = cacheDir ?: return null
        if (!dir.exists() && !dir.mkdirs()) return null
        return File(dir, "${key.hashCode().toUInt().toString(16)}.json")
    }

    private fun diskFresh(key: String, maxAgeMs: Long): Boolean {
        val file = cacheFile(key) ?: return false
        return file.exists() && System.currentTimeMillis() - file.lastModified() <= maxAgeMs
    }

    private fun <T : Any> readDisk(key: String, type: Type): T? {
        val file = cacheFile(key)?.takeIf { it.exists() } ?: return null
        return runCatching { gson.fromJson<T>(file.readText(), type) }.getOrNull()
    }

    private fun <T> writeDisk(key: String, value: T, type: Type) {
        val file = cacheFile(key) ?: return
        runCatching { file.writeText(gson.toJson(value, type)) }
    }

    private suspend fun <T : Any> loadList(
        key: String,
        type: Type,
        fetch: suspend () -> List<T>?
    ): List<T> {
        cached<List<T>>(key)?.let { return it }
        readDisk<List<T>>(key, type)?.let { disk ->
            cache[key] = disk
            if (!diskFresh(key, LIST_FRESH_MS)) {
                refreshScope.launch {
                    val fresh = runCatching { fetch() }.getOrNull()
                    if (!fresh.isNullOrEmpty()) {
                        cache[key] = fresh
                        writeDisk(key, fresh, type)
                    }
                }
            }
            return disk
        }
        val result = runCatching { fetch() }.getOrNull() ?: return emptyList()
        cache[key] = result
        if (result.isNotEmpty()) writeDisk(key, result, type)
        return result
    }

    private suspend fun <T : Any> loadDetail(
        key: String,
        type: Type,
        fetch: suspend () -> T?
    ): T? {
        cached<T>(key)?.let { return it }
        readDisk<T>(key, type)?.let { disk ->
            cache[key] = disk
            if (!diskFresh(key, DETAIL_FRESH_MS)) {
                refreshScope.launch {
                    runCatching { fetch() }.getOrNull()?.let { fresh ->
                        cache[key] = fresh
                        writeDisk(key, fresh, type)
                    }
                }
            }
            return disk
        }
        val result = runCatching { fetch() }.getOrNull() ?: return null
        cache[key] = result
        writeDisk(key, result, type)
        return result
    }

    suspend fun authenticate(serverUrl: String, username: String, password: String): AuthResult =
        withContext(Dispatchers.IO) {
            val base = XtreamUrls.normalizeBase(serverUrl)
            if (base.isBlank() || username.isBlank() || password.isBlank()) {
                return@withContext AuthResult.Failure(null)
            }
            try {
                val root = service(base).authenticate(username.trim(), password)
                val info = root.get("user_info")?.takeIf { it.isJsonObject }?.asJsonObject
                val auth = info?.get("auth")?.let { element ->
                    runCatching { element.asInt }.getOrDefault(0)
                } ?: 0
                if (auth == 1) {
                    AuthResult.Success(
                        status = info?.get("status")?.takeIf { it.isJsonPrimitive }?.asString,
                        expiresAt = info?.get("exp_date")?.takeIf { it.isJsonPrimitive }?.asString
                    )
                } else {
                    val message = info?.get("message")?.takeIf { it.isJsonPrimitive }?.asString
                    AuthResult.Failure(message)
                }
            } catch (t: Throwable) {
                AuthResult.Failure(t.message)
            }
        }

    suspend fun liveCategories(session: Session): List<CategoryDto> = withContext(Dispatchers.IO) {
        val key = cacheKey(session, "live_categories")
        loadList(key, object : TypeToken<List<CategoryDto>>() {}.type) {
            service(session.serverUrl)
                .liveCategories(session.username, session.password, "get_live_categories")
                .orEmpty()
        }
    }

    suspend fun liveStreams(session: Session): List<LiveStreamDto> = withContext(Dispatchers.IO) {
        val key = cacheKey(session, "live_streams")
        loadList(key, object : TypeToken<List<LiveStreamDto>>() {}.type) {
            service(session.serverUrl)
                .liveStreams(session.username, session.password, "get_live_streams")
                .orEmpty()
        }
    }

    suspend fun vodCategories(session: Session): List<CategoryDto> = withContext(Dispatchers.IO) {
        val key = cacheKey(session, "vod_categories")
        loadList(key, object : TypeToken<List<CategoryDto>>() {}.type) {
            service(session.serverUrl)
                .vodCategories(session.username, session.password, "get_vod_categories")
                .orEmpty()
        }
    }

    suspend fun vodStreams(session: Session): List<VodStreamDto> = withContext(Dispatchers.IO) {
        val key = cacheKey(session, "vod_streams")
        loadList(key, object : TypeToken<List<VodStreamDto>>() {}.type) {
            service(session.serverUrl)
                .vodStreams(session.username, session.password, "get_vod_streams")
                .orEmpty()
        }
    }

    suspend fun seriesCategories(session: Session): List<CategoryDto> = withContext(Dispatchers.IO) {
        val key = cacheKey(session, "series_categories")
        loadList(key, object : TypeToken<List<CategoryDto>>() {}.type) {
            service(session.serverUrl)
                .seriesCategories(session.username, session.password, "get_series_categories")
                .orEmpty()
        }
    }

    suspend fun seriesList(session: Session): List<SeriesDto> = withContext(Dispatchers.IO) {
        val key = cacheKey(session, "series_list")
        loadList(key, object : TypeToken<List<SeriesDto>>() {}.type) {
            service(session.serverUrl)
                .seriesList(session.username, session.password, "get_series")
                .orEmpty()
        }
    }

    suspend fun vodInfo(session: Session, vodId: String): VodInfoResponse? =
        withContext(Dispatchers.IO) {
            val key = cacheKey(session, "vod_info_$vodId")
            loadDetail(key, object : TypeToken<VodInfoResponse>() {}.type) {
                service(session.serverUrl)
                    .vodInfo(session.username, session.password, "get_vod_info", vodId)
            }
        }

    suspend fun seriesInfo(session: Session, seriesId: String): SeriesInfoResponse? =
        withContext(Dispatchers.IO) {
            val key = cacheKey(session, "series_info_$seriesId")
            loadDetail(key, object : TypeToken<SeriesInfoResponse>() {}.type) {
                service(session.serverUrl)
                    .seriesInfo(session.username, session.password, "get_series_info", seriesId)
            }
        }

    suspend fun shortEpg(session: Session, streamId: String, limit: Int = 1): List<EpgListingDto> =
        withContext(Dispatchers.IO) {
            runCatching {
                service(session.serverUrl)
                    .shortEpg(session.username, session.password, "get_short_epg", streamId, limit)
                    ?.listings
                    .orEmpty()
            }.getOrDefault(emptyList())
        }

    /** Reprograma el orden de temporadas para consumo directo en UI. */
    fun orderedSeasons(seasons: List<SeasonDto>?): List<SeasonDto> =
        seasons.orEmpty().sortedBy { it.number }

    fun clearCache() {
        cache.clear()
        cacheDir?.listFiles()?.forEach { it.delete() }
    }

    private companion object {
        const val LIST_FRESH_MS = 15 * 60_000L
        const val DETAIL_FRESH_MS = 6 * 60 * 60_000L
    }
}
