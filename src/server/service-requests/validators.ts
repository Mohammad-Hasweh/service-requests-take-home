import {z} from "zod";

export const requestTypeSchema = z.enum([
  "outage",        
  "billing",       
  "start_service",
  "stop_service",  
  "other",        
]);

export const requestPrioritySchema = z.enum([
  "low",    
  "medium", 
  "high",   
]);

export const requestStatusSchema = z.enum([
  "submitted",   
  "in_progress", 
  "resolved",    
  "rejected",   
  "closed",      
]);

// Schema for comment visibility — controls who can see the comment
export const commentVisibilitySchema = z.enum([
  "public",   // Visible to customers and admins
  "internal", // Visible only to admins
]);


// ─── Procedure Input Schemas ───

export const getRequestInput = z.object({
  id: z.string().uuid("Invalid request ID format"),
});


export const createRequestInput = z.object(
    {
        type:requestTypeSchema,
        priority:requestPrioritySchema,
        description:z.string().
        min(10, "Description must be at least 10 characters")  
        .max(2000, "Description must be at most 2000 characters"),

    }
)



export const listAllInput = z.object({

  status: requestStatusSchema.optional(),

  priority: requestPrioritySchema.optional(),

  sort: z.enum(["asc", "desc"]).optional().default("desc"),
});




export const updateStatusInput = z.object({
  id: z.string().uuid("Invalid request ID format"),
  status: requestStatusSchema,
});


export const addCommentInput = z.object({
  id: z.string().uuid("Invalid request ID format"),
  // Whether this comment is visible to customers or internal-only
  visibility: commentVisibilitySchema,

  body: z
    .string()
    .min(1, "Comment body cannot be empty")        
    .max(2000, "Comment must be at most 2000 characters"), 
});
