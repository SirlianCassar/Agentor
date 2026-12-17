import type { AppIconName } from '../lib/iconTypes'
import type { Icon, IconWeight } from '@phosphor-icons/react/lib'
import { AppWindow } from '@phosphor-icons/react/AppWindow'
import { Archive } from '@phosphor-icons/react/Archive'
import { ArrowsLeftRight } from '@phosphor-icons/react/ArrowsLeftRight'
import { BookOpen } from '@phosphor-icons/react/BookOpen'
import { ClipboardText } from '@phosphor-icons/react/ClipboardText'
import { CopySimple } from '@phosphor-icons/react/CopySimple'
import { LockSimple } from '@phosphor-icons/react/LockSimple'
import { LockSimpleOpen } from '@phosphor-icons/react/LockSimpleOpen'
import { Crosshair } from '@phosphor-icons/react/Crosshair'
import { CurrencyDollar } from '@phosphor-icons/react/CurrencyDollar'
import { Desktop } from '@phosphor-icons/react/Desktop'
import { DotsSixVertical } from '@phosphor-icons/react/DotsSixVertical'
import { DownloadSimple } from '@phosphor-icons/react/DownloadSimple'
import { EnvelopeSimple } from '@phosphor-icons/react/EnvelopeSimple'
import { FileArrowDown } from '@phosphor-icons/react/FileArrowDown'
import { FileArrowUp } from '@phosphor-icons/react/FileArrowUp'
import { Files } from '@phosphor-icons/react/Files'
import { FloppyDisk } from '@phosphor-icons/react/FloppyDisk'
import { Folder } from '@phosphor-icons/react/Folder'
import { FolderOpen } from '@phosphor-icons/react/FolderOpen'
import { GearSix } from '@phosphor-icons/react/GearSix'
import { GitCommit } from '@phosphor-icons/react/GitCommit'
import { Info } from '@phosphor-icons/react/Info'
import { Link } from '@phosphor-icons/react/Link'
import { ListBullets } from '@phosphor-icons/react/ListBullets'
import { ListChecks } from '@phosphor-icons/react/ListChecks'
import { MagnifyingGlass } from '@phosphor-icons/react/MagnifyingGlass'
import { Monitor } from '@phosphor-icons/react/Monitor'
import { Newspaper } from '@phosphor-icons/react/Newspaper'
import { Note } from '@phosphor-icons/react/Note'
import { Package } from '@phosphor-icons/react/Package'
import { PencilSimple } from '@phosphor-icons/react/PencilSimple'
import { Phone } from '@phosphor-icons/react/Phone'
import { Plus } from '@phosphor-icons/react/Plus'
import { ShieldCheck } from '@phosphor-icons/react/ShieldCheck'
import { SlidersHorizontal } from '@phosphor-icons/react/SlidersHorizontal'
import { SquaresFour } from '@phosphor-icons/react/SquaresFour'
import { Stack } from '@phosphor-icons/react/Stack'
import { Tag } from '@phosphor-icons/react/Tag'
import { TerminalWindow } from '@phosphor-icons/react/TerminalWindow'
import { Trash } from '@phosphor-icons/react/Trash'
import { Tray } from '@phosphor-icons/react/Tray'
import { Warehouse } from '@phosphor-icons/react/Warehouse'
import { Wrench } from '@phosphor-icons/react/Wrench'
import { X } from '@phosphor-icons/react/X'
import { Minus } from '@phosphor-icons/react/Minus'
import { Check } from '@phosphor-icons/react/Check'
import { IdentificationCard } from '@phosphor-icons/react/IdentificationCard'
import { PlugsConnected } from '@phosphor-icons/react/PlugsConnected'
import { MagicWand } from '@phosphor-icons/react/MagicWand'
import { Warning } from '@phosphor-icons/react/Warning'
import { Timer } from '@phosphor-icons/react/Timer'
import { Star } from '@phosphor-icons/react/Star'
import { Books } from '@phosphor-icons/react/Books'
import { CaretRight } from '@phosphor-icons/react/CaretRight'
import { ArrowSquareOut } from '@phosphor-icons/react/ArrowSquareOut'
import { ArrowSquareIn } from '@phosphor-icons/react/ArrowSquareIn'
import { Translate } from '@phosphor-icons/react/Translate'
import { PushPin } from '@phosphor-icons/react/PushPin'
import { PushPinSlash } from '@phosphor-icons/react/PushPinSlash'
import { CaretDown } from '@phosphor-icons/react/CaretDown'

const icons: Record<AppIconName, Icon> = {
  add: Plus,
  archive: Archive,
  asciiWall: TerminalWindow,
  screenEmulator: Desktop,
  book: BookOpen,
  box: Package,
  call: Phone,
  channels: Stack,
  close: X,
  copy: CopySimple,
  dashboard: SquaresFour,
  delete: Trash,
  display: Monitor,
  download: DownloadSimple,
  edit: PencilSimple,
  exchange: DotsSixVertical,
  exportData: FileArrowUp,
  exportMail: EnvelopeSimple,
  folder: Folder,
  folderOpen: FolderOpen,
  grid: SquaresFour,
  hangar: Warehouse,
  history: Archive,
  inbox: Tray,
  info: Info,
  importData: FileArrowDown,
  link: Link,
  list: ListBullets,
  mail: EnvelopeSimple,
  maintenance: Wrench,
  money: CurrencyDollar,
  news: Newspaper,
  notes: Note,
  phone: Phone,
  portal: AppWindow,
  preferences: SlidersHorizontal,
  save: FloppyDisk,
  search: MagnifyingGlass,
  settings: GearSix,
  shield: ShieldCheck,
  systemReport: ClipboardText,
  swap: ArrowsLeftRight,
  tag: Tag,
  target: Crosshair,
  template: Files,
  tool: ListChecks,
  version: GitCommit,
  minimize: Minus,
  check: Check,
  caseFile: IdentificationCard,
  plug: PlugsConnected,
  fill: MagicWand,
  warning: Warning,
  timer: Timer,
  star: Star,
  library: Books,
  caretRight: CaretRight,
  detach: ArrowSquareOut,
  attach: ArrowSquareIn,
  translate: Translate,
  lock: LockSimple,
  unlock: LockSimpleOpen,
  pin: PushPin,
  unpin: PushPinSlash,
  caretDown: CaretDown,
}

export const UiIcon = ({ name, className, weight = 'fill' }: { name: AppIconName; className?: string; weight?: IconWeight }) => {
  const IconComponent = icons[name]
  return (
    <IconComponent
      aria-hidden
      className={`ui-icon${className ? ` ${className}` : ''}`}
      data-icon={name}
      weight={weight}
      size={16}
    />
  )
}
