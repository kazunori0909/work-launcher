import { CheatSheet, Code, Fold, H3, Table } from '../../parts'
import type { SectionProps } from '../../parts'
import { MEDIA_CHEATS_EN } from '../../examples.en'

/** ヘルプの章「メディア」（英語） */
export function Media({ platform }: SectionProps): React.JSX.Element {
  return (
    <>
      <H3 id="cheat-sheet">Cheat sheet</H3>
      <CheatSheet cheats={MEDIA_CHEATS_EN} platform={platform} />

      <H3 id="image">Image (image)</H3>
      <p>
        Shows an image. Clicking it shows it large inside the window (close it with the close
        button, Esc, or by clicking the background).
      </p>
      <Code lang="yaml">{`- image: launcher/img/diagram.png
  width: 50%      # a number means px (width: 300); % is a share of the page width
  label: Diagram  # text shown if the image cannot be loaded (optional)
- image: launcher/img/logo.svg
  width: 96
  zoom: false     # do not enlarge on click`}</Code>
      <p>
        Images line up side by side like other items. Two images with <code>width: 50%</code> fit on
        one line. Without width, the image is shown at its own size.
      </p>
      <p>
        A relative path is read from the launcher folder. Absolute paths and{' '}
        <code>{'${workDir}'}</code> also work, so the image may be outside the launcher folder. An{' '}
        <code>https</code> URL works too. When the file changes, the image is shown again.
      </p>

      <H3 id="gallery">Gallery (gallery)</H3>
      <p>
        Give a folder and its images and videos are shown as tiles. Clicking one shows it large
        inside the window; use ← → to move to the previous or next one. Videos play in place.
      </p>
      <Code lang="yaml">{`- gallery: docs/screenshots   # relative to the working folder; absolute paths such as C:\\… also work
  layout: justified           # layout (see the table below)
  size: 200                   # tile width in px (default 160); row height for justified
  aspect: 16/9                # tile ratio for grid (default 1/1)
  caption: false              # hide file names (default true)
  sort: date                  # newest first (default name: by name)
  subfolders: true            # include subfolders, each under its own heading
  files: ['*.png', '*.pdf']   # files to show (default: images and videos)`}</Code>
      <Table
        head={['layout', 'Arrangement']}
        rows={[
          ['grid', 'Tiles cropped to the same size (default)'],
          ['justified', 'Keeps aspect ratio; rows of equal height, read left to right'],
          ['masonry', 'Keeps aspect ratio; packed into columns, top to bottom'],
          ['list', 'One file per row, with name, type, size and modified date']
        ]}
      />
      <Table
        head={['Type', 'Extensions', 'On click']}
        rows={[
          ['Image', 'png, jpg, gif, webp, svg, avif, bmp, ico', 'Shown large'],
          ['Video', 'mp4, webm, m4v, ogv', 'Shown large and played'],
          ['Other', 'Those chosen with files', 'Opened in the default app']
        ]}
      />
      <p>
        Files other than images and videos show a thumbnail made by the OS, such as the first page
        of a PDF (a file icon when it cannot make one; which types work depends on the OS and the
        installed apps). The folder may be outside the launcher folder. When files are added to or
        removed from the folder, the gallery updates. To make a whole page a gallery, put only a
        gallery on that page. Click the folder name at the top to open the folder.
      </p>
      <Fold title="Details">
        <p>
          <code>files</code> are wildcards matched against file names: <code>*</code> (any number of
          characters) and <code>?</code> (one character), ignoring case. Files and folders starting
          with <code>.</code> are not shown. A gallery shows up to 2000 files. Only videos the app
          (Chromium) can play are played; for mp4, that means formats such as H.264.
        </p>
      </Fold>

      <H3 id="sounds">Sound gallery (sounds)</H3>
      <p>
        Give a folder and its audio files are listed. Subfolders are not indented; each gets a
        heading with its path (bgm / battle). Headings start closed; click one to open it. Click ▶
        or the file name to play, and click again to stop. The bar on the right is the position:
        clicking or dragging it only moves the position (on a row that is not playing, the next ▶
        starts from there). Playing another sound stops the previous one.
      </p>
      <Code lang="yaml">{`- sounds: assets/audio        # relative to the working folder; absolute paths such as C:\\… also work
  expanded: true              # open all headings at first (default false: closed)
  sort: date                  # newest first (default name: by name)
  files: ['*.wav', '*.ogg']   # only to narrow down (default: all audio formats below)
  width: 50%                  # frame width (default: up to 620px). Two at 50% sit side by side`}</Code>
      <Table
        head={['Type', 'Extensions', 'On click']}
        rows={[
          ['Audio', 'wav, mp3, ogg, m4a, flac, opus, aac', 'Play / stop'],
          ['Other', 'Those chosen with files', 'Opened in the default app']
        ]}
      />
      <p>
        Click the folder name on the left of the top bar to open the folder. The volume (click the
        speaker to mute), loop and speed (0.5–2×, pitch unchanged) on the right are shared by all
        sounds items. With two sounds items, both use the same values, and a change in either
        applies to both. They are not remembered: reopening the window resets them.
      </p>
      <Fold title="Details">
        <p>
          Files directly in the folder come first, then subfolders by name. Folders without audio
          get no heading. The length of each sound is read when its row scrolls into view. Moving to
          another page stops the sound. The rules for <code>files</code>, names starting with{' '}
          <code>.</code> and the 2000-file limit are the same as for gallery.
        </p>
      </Fold>
    </>
  )
}
