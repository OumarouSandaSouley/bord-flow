"use client"
import React, { useEffect, useState } from 'react'
import WorkspaceHeader, { WorkspaceViewMode } from '../../workspace/_components/WorkspaceHeader'
import Editor from '../../workspace/_components/Editor'
import { useConvex } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { FILE } from '../../dashboard/_components/FileList'
import Canvas from '../../workspace/_components/Canvas'
import { Id } from '@/convex/_generated/dataModel'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

function SharePage({ params }: { params: { fileId: string } }) {
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>('document')
  const convex = useConvex()
  const [fileData, setFileData] = useState<FILE | null | undefined>(undefined)

  useEffect(() => {
    params.fileId && loadPublicFile()
  }, [params.fileId])

  const loadPublicFile = async () => {
    const result = await convex.query(api.files.getPublicFileById, {
      _id: params.fileId as Id<'files'>,
    })
    setFileData(result)
  }

  if (fileData === undefined) {
    return (
      <div className='flex items-center justify-center h-screen text-muted-foreground'>
        Chargement…
      </div>
    )
  }

  if (!fileData) {
    return (
      <div className='flex flex-col items-center justify-center h-screen gap-4 px-6 text-center'>
        <h1 className='text-xl font-semibold'>Fichier non disponible</h1>
        <p className='text-muted-foreground max-w-md'>
          Ce lien n&apos;est pas valide ou le partage public a été désactivé par le propriétaire.
        </p>
        <Button asChild variant='outline'>
          <Link href='/'>Retour à l&apos;accueil</Link>
        </Button>
      </div>
    )
  }

  return (
    <div>
      <WorkspaceHeader
        fileName={fileData.fileName}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        readOnly
      />

      <div className='h-[calc(100vh-57px)]'>
        {viewMode === 'document' ? (
          <Editor onSaveTrigger={false} fileId={params.fileId} fileData={fileData} readOnly />
        ) : (
          <Canvas onSaveTrigger={false} fileId={params.fileId} fileData={fileData} readOnly />
        )}
      </div>
    </div>
  )
}

export default SharePage