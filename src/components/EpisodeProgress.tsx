import { setProgress, setStatus } from '@/stores/watchActions';
import { episodeCounts, nextEpisode } from '@/utils/watch';
import type { WatchListItem } from '@/types/watch';

interface EpisodeProgressProps {
  item: WatchListItem;
}

const range = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

const selectClass = 'min-h-11 rounded-lg border border-line bg-surface px-2 text-sm text-fg';

// `progress` is the last episode watched (watch spec W-E2)
export const EpisodeProgress = ({ item }: EpisodeProgressProps) => {
  const counts = episodeCounts(item);
  const progress = item.progress;
  const next = nextEpisode(progress, counts);
  const season = progress?.season ?? 1;
  const inSeason = counts[season - 1];
  // Without episode counts from the streaming data, leave room to keep counting
  const episodeOptions = range(inSeason || Math.max(progress?.episode ?? 0, 30));

  return (
    <section>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-subtle">Progress</h3>
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface-raised p-3">
        <p className="text-sm text-fg">
          {progress
            ? `Watched through S${progress.season} · E${progress.episode}${inSeason ? ` of ${inSeason}` : ''}`
            : 'Not started'}
        </p>
        {next ? (
          <button
            type="button"
            onClick={() => setProgress(item, next)}
            className="min-h-11 rounded-lg border border-line bg-surface px-3 text-sm font-semibold text-fg active:bg-line"
          >
            ✓ Watched S{next.season} · E{next.episode}
          </button>
        ) : (
          item.status !== 'completed' && (
            <button
              type="button"
              onClick={() => setStatus(item, 'completed')}
              className="min-h-11 rounded-lg border border-line bg-surface px-3 text-sm font-semibold text-fg active:bg-line"
            >
              Finished the series? Mark completed
            </button>
          )
        )}
        <div className="flex items-center gap-2 text-sm text-muted">
          <span className="flex-1">Jump to</span>
          <select
            aria-label="Season"
            value={progress ? season : ''}
            onChange={e => setProgress(item, { season: Number(e.target.value), episode: 1 })}
            className={selectClass}
          >
            {!progress && <option value="">Season</option>}
            {range(Math.max(counts.length, season)).map(option => (
              <option key={option} value={option}>
                Season {option}
              </option>
            ))}
          </select>
          <select
            aria-label="Episode"
            value={progress?.episode ?? ''}
            onChange={e => setProgress(item, { season, episode: Number(e.target.value) })}
            className={selectClass}
          >
            {!progress && <option value="">Episode</option>}
            {episodeOptions.map(option => (
              <option key={option} value={option}>
                Ep {option}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
};
