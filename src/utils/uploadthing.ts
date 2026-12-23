import { OurFileRouter } from '@/app/api/uploadthing/core';
import {
    generateReactHelpers,
    generateUploadButton,
    generateUploadDropzone,
} from '@uploadthing/react';
import { uploadFetch } from '@/lib/uploadFetch';

export const UploadButton = generateUploadButton<OurFileRouter>();
export const UploadDropzone = generateUploadDropzone<OurFileRouter>();

export const { useUploadThing } = generateReactHelpers<OurFileRouter>({
    fetch: uploadFetch,
});
