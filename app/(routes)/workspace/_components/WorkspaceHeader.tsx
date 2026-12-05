"use client"
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from '@/components/ui/input'
import { FileText, Link, Pencil, Save } from 'lucide-react'
import Image from 'next/image'
import React, { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'

export type WorkspaceViewMode = 'document' | 'canvas'

type WorkspaceHeaderProps = {
  fileName?: string
  fileId?: string
  isPublic?: boolean
  viewMode: WorkspaceViewMode
  onViewModeChange: (mode: WorkspaceViewMode) => void
  onSave?: () => void
  readOnly?: boolean
  onPublicChange?: (isPublic: boolean) => void
}

function WorkspaceHeader({
  fileName,
  fileId,
  isPublic = false,
  viewMode,
  onViewModeChange,
  onSave,
  readOnly = false,
  onPublicChange,
}: WorkspaceHeaderProps) {
  const [shareOpen, setShareOpen] = useState(false)
  const [publicEnabled, setPublicEnabled] = useState(isPublic)
  const setFilePublic = useMutation(api.files.setFilePublic)

  useEffect(() => {
    setPublicEnabled(isPublic)
  }, [isPublic])

  const shareUrl =
    typeof window !== 'undefined' && fileId
      ? `${window.location.origin}/share/${fileId}`
      : ''

  const togglePublic = async (enabled: boolean) => {
    if (!fileId) return
    setPublicEnabled(enabled)
    try {
      await setFilePublic({ _id: fileId as Id<'files'>, isPublic: enabled })
      onPublicChange?.(enabled)
      toast(enabled ? 'Lien public activé' : 'Lien public désactivé')
    } catch {
      setPublicEnabled(!enabled)
      toast('Impossible de mettre à jour le partage')
    }
  }

  const copyShareLink = async () => {
    if (!shareUrl) return
    await navigator.clipboard.writeText(shareUrl)
    toast('Lien copié dans le presse-papiers')
  }

  return (
    <div className='p-3 border-b bg-background flex justify-between items-center gap-4 flex-wrap'>
      <div className='flex gap-2 items-center min-w-0'>
        <Image src='/logo-1.png' alt='logo' height={40} width={40} />
        <h2 className='font-semibold truncate max-w-[200px] sm:max-w-md'>
          {fileName || 'Sans titre'}
        </h2>
        {readOnly && (
          <span className='text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full shrink-0'>
            Lecture seule
          </span>
        )}
      </div>

      <div className='flex items-center gap-1 bg-muted rounded-lg p-1'>
        <Button
          type='button'
          variant={viewMode === 'document' ? 'default' : 'ghost'}
          className={`h-8 text-[12px] gap-2 ${
            viewMode === 'document' ? 'bg-background shadow-sm text-foreground hover:bg-background' : ''
          }`}
          onClick={() => onViewModeChange('document')}
        >
          <FileText className='h-4 w-4' /> Document
        </Button>
        <Button
          type='button'
          variant={viewMode === 'canvas' ? 'default' : 'ghost'}
          className={`h-8 text-[12px] gap-2 ${
            viewMode === 'canvas' ? 'bg-background shadow-sm text-foreground hover:bg-background' : ''
          }`}
          onClick={() => onViewModeChange('canvas')}
        >
          <Pencil className='h-4 w-4' /> Canvas
        </Button>
      </div>

      <div className='flex items-center gap-4'>
        <ThemeToggle />
        {!readOnly && (
          <>
            <Button
              className='h-8 text-[12px] gap-2 bg-yellow-500 hover:bg-yellow-600'
              onClick={() => onSave?.()}
            >
              <Save className='h-4 w-4' /> Save
            </Button>
            <Dialog open={shareOpen} onOpenChange={setShareOpen}>
              <DialogTrigger asChild>
                <Button className='h-8 text-[12px] gap-2 bg-blue-600 hover:bg-blue-700'>
                  Share <Link className='h-4 w-4' />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Partager le fichier</DialogTitle>
                  <DialogDescription>
                    Activez l&apos;accès public pour permettre à toute personne disposant du lien de
                    consulter le document et le canvas en lecture seule.
                  </DialogDescription>
                </DialogHeader>
                <div className='space-y-4 pt-2'>
                  <label className='flex items-center justify-between gap-4 cursor-pointer'>
                    <span className='text-sm font-medium'>Lien public (lecture seule)</span>
                    <input
                      type='checkbox'
                      className='h-4 w-4 accent-blue-600'
                      checked={publicEnabled}
                      onChange={(e) => togglePublic(e.target.checked)}
                    />
                  </label>
                  {publicEnabled && shareUrl && (
                    <div className='flex gap-2'>
                      <Input readOnly value={shareUrl} className='text-xs' />
                      <Button type='button' variant='outline' onClick={copyShareLink}>
                        Copier
                      </Button>
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          </>
        )}
      </div>
    </div>
  )
}

export default WorkspaceHeader