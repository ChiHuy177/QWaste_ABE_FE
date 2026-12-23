import { createUploadthing, type FileRouter } from 'uploadthing/next';
import { requireUploadUser } from '@/lib/upload-auth';

const f = createUploadthing();

export const ourFileRouter = {
    imageUploader: f({
        image: {
            maxFileSize: '16MB',
            maxFileCount: 1,
        },
        pdf: {
            maxFileSize: '16MB',
            maxFileCount: 1,
        },
    })
        .middleware(async ({ req }) => {
            const user = await requireUploadUser(req);

            return { userId: user.id };
        })
        .onUploadComplete(async ({ metadata, file }) => {
            console.log('Upload complete for userId:', metadata.userId);

            console.log('file url', file.ufsUrl);

            return { uploadedBy: metadata.userId };
        }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
