'use client'

import * as Select from '@radix-ui/react-select'
import { Check, ChevronDown, ChevronUp, GitBranch } from 'lucide-react'
import { useRouter } from 'next/navigation'
import type { DocsVersion } from '@/lib/versions'

type VersionChoice = {
  url: string
  version: DocsVersion
}

type VersionSelectProps = {
  current: string
  choices: VersionChoice[]
}

export function VersionSelect({ current, choices }: VersionSelectProps) {
  const router = useRouter()
  const selected = choices.find(({ url }) => url === current)
  const releases = choices.filter(({ version }) => version.channel)
  const archive = choices.filter(({ version }) => !version.channel)

  return (
    <Select.Root
      value={current}
      onValueChange={(url) => router.push(url)}
    >
      <Select.Trigger
        aria-label="Documentation version"
        className="group inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-fd-border bg-fd-background px-3 text-[0.8125rem] font-medium whitespace-nowrap text-fd-foreground transition-colors hover:bg-fd-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-primary data-[state=open]:bg-fd-accent motion-reduce:transition-none max-[360px]:gap-1.5 max-[360px]:px-2.5"
      >
        <GitBranch
          aria-hidden="true"
          className="size-3.5 shrink-0 text-fd-primary max-[400px]:hidden"
        />
        <Select.Value>
          {selected && <VersionName version={selected.version} />}
        </Select.Value>
        <Select.Icon asChild>
          <ChevronDown
            aria-hidden="true"
            className="size-3.5 shrink-0 text-fd-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-180 motion-reduce:transition-none"
          />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="z-50 max-h-[var(--radix-select-content-available-height)] w-44 min-w-[var(--radix-select-trigger-width)] max-w-[var(--radix-select-content-available-width)] overflow-hidden rounded-xl border border-fd-border bg-fd-popover text-fd-popover-foreground shadow-lg"
        >
          <Select.ScrollUpButton className="flex h-6 items-center justify-center bg-fd-popover text-fd-muted-foreground">
            <ChevronUp
              aria-hidden="true"
              className="size-3.5"
            />
          </Select.ScrollUpButton>
          <Select.Viewport className="p-1">
            <Select.Group>
              <Select.Label className="sr-only">Release channels</Select.Label>
              {releases.map(renderVersionOption)}
            </Select.Group>
            {archive.length > 0 && (
              <Select.Group className="mt-1 border-t border-fd-border pt-1">
                <Select.Label className="block px-3 pt-1.5 pb-1 text-xs text-fd-muted-foreground">
                  Archive
                </Select.Label>
                {archive.map(renderVersionOption)}
              </Select.Group>
            )}
          </Select.Viewport>
          <Select.ScrollDownButton className="flex h-6 items-center justify-center bg-fd-popover text-fd-muted-foreground">
            <ChevronDown
              aria-hidden="true"
              className="size-3.5"
            />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}

function renderVersionOption({ url, version }: VersionChoice) {
  return (
    <Select.Item
      key={url}
      value={url}
      className="relative flex min-h-10 cursor-pointer items-center rounded-lg py-2 ps-3 pe-9 text-sm whitespace-nowrap select-none data-[state=checked]:bg-fd-primary/8 data-[state=checked]:text-fd-primary data-[highlighted]:bg-fd-accent data-[highlighted]:outline-2 data-[highlighted]:-outline-offset-2 data-[highlighted]:outline-fd-primary"
    >
      <Select.ItemText>
        <VersionName version={version} />
      </Select.ItemText>
      <Select.ItemIndicator className="absolute end-3 inline-flex text-fd-primary">
        <Check
          aria-hidden="true"
          className="size-3.5"
        />
      </Select.ItemIndicator>
    </Select.Item>
  )
}

function VersionName({ version }: { version: DocsVersion }) {
  return (
    <>
      <span className="font-medium tabular-nums">{version.label}</span>
      {version.channel && (
        <span className="font-normal"> ({version.channel})</span>
      )}
    </>
  )
}
