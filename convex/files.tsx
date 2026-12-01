import {v} from 'convex/values';
import { mutation, query } from './_generated/server';

export const createFile=mutation({
    args:{
        fileName:v.string(),
        teamId:v.string(),
        createdBy:v.string(),
        archive:v.boolean(),
        document:v.string(),
        whiteboard:v.string(),
        isPublic:v.optional(v.boolean()),
    },
    handler:async(ctx, args) =>{
        const result=await ctx.db.insert('files',{
            ...args,
            isPublic: args.isPublic ?? false,
        });
        return result;
    },
})

export const getFiles=query({
    args:{
        teamId:v.string()
    },
    handler:async(ctx, args)=> {
        const result=ctx.db.query('files')
        .filter(q=>q.eq(q.field('teamId'),args.teamId))
        .order('desc')
        .collect();

        return result;
    },
})

export const updateDocument=mutation({
    args:{
        _id:v.id('files'),
        document:v.string()
    },
    handler:async(ctx, args) =>{
        const result =await ctx.db.patch(args._id,{document:args.document});
        return result;
    },
})

export const updateWhiteboard=mutation({
    args:{
        _id:v.id('files'),
        whiteboard:v.string()
    },
    handler:async(ctx, args) =>{
        const result =await ctx.db.patch(args._id,{whiteboard:args.whiteboard});
        return result;
    },
})



export const getFileById=query({
    args:{
        _id:v.id('files')
    },
    handler:async(ctx, args)=> {
        const result=await ctx.db.get(args._id);
        return result;
    },
})

export const getPublicFileById=query({
    args:{
        _id:v.id('files')
    },
    handler:async(ctx, args)=> {
        const file=await ctx.db.get(args._id);
        if(!file||!file.isPublic){
            return null;
        }
        return file;
    },
})

export const setFilePublic=mutation({
    args:{
        _id:v.id('files'),
        isPublic:v.boolean(),
    },
    handler:async(ctx, args) =>{
        return await ctx.db.patch(args._id,{isPublic:args.isPublic});
    },
})