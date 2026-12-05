"use client"
import React, { useEffect, useState } from 'react'
import WorkspaceHeader, { WorkspaceViewMode } from '../_components/WorkspaceHeader'
import Editor from '../_components/Editor'
import { useConvex } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { FILE } from '../../dashboard/_components/FileList';
import Canvas from '../_components/Canvas';
import { Id } from '@/convex/_generated/dataModel';

function Workspace({params}:any) {
   const [triggerSave,setTriggerSave]=useState(false);
   const [viewMode, setViewMode] = useState<WorkspaceViewMode>('document');
   const convex=useConvex();
   const [fileData,setFileData]=useState<FILE|any>();
   useEffect(()=>{
    params.fileId&&getFileData();
   },[params.fileId])

   const getFileData=async()=>{
    const result=await convex.query(api.files.getFileById,{_id:params.fileId as Id<'files'>})
    setFileData(result);
  }
  return (
    <div className='min-h-screen bg-background'>
      <WorkspaceHeader
        fileName={fileData?.fileName}
        fileId={params.fileId}
        isPublic={fileData?.isPublic}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onSave={()=>setTriggerSave(!triggerSave)}
        onPublicChange={(isPublic)=>setFileData((prev: FILE) => prev && { ...prev, isPublic })}
      />

      <div className='h-[calc(100vh-57px)]'>
        {viewMode === 'document' ? (
          <Editor
            onSaveTrigger={triggerSave}
            fileId={params.fileId}
            fileData={fileData}
          />
        ) : (
          <Canvas
            onSaveTrigger={triggerSave}
            fileId={params.fileId}
            fileData={fileData}
          />
        )}
      </div>
    </div>
  )
}

export default Workspace