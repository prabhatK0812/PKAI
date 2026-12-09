

import express from 'express'
import { auth } from '../middlewares/auth.js';
import { generateArticle, generateBlogTitle, generateImage, removeImageBackground, removeImageObject, resumeReview, chatWithResume } from '../controllers/aiController.js';
import { upload } from '../configs/multer.js';

const aiRouter = express.Router(); // we have created new router

// we will provide route, auth middleware & controller fun :

aiRouter.post('/generate-article', auth, generateArticle)  
aiRouter.post('/generate-blog-title', auth, generateBlogTitle)
aiRouter.post('/generate-image', auth , generateImage)

aiRouter.post('/remove-image-background',upload.single('image'), auth, removeImageBackground)

aiRouter.post('/remove-image-object', upload.single('image'), auth, removeImageObject)

aiRouter.post('/resume-review', upload.single('resume'), auth, resumeReview)

aiRouter.post('/chat-with-resume', auth, chatWithResume)

// exporting :
export default aiRouter

// Now add this router in server.js file