import { useAuth } from '@clerk/clerk-react';
import { Hash, Sparkles } from 'lucide-react'
import React, { useState } from 'react'

import toast from 'react-hot-toast';
import Markdown from 'react-markdown';
import axios from 'axios'

// adding backend url :
axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const BlogTitles = () => {


  // array for blog categories :
  const blogCategories = ['General', 'Technology', 'Business', 'Health', 'Lifestyle', 'Education', 'Travel', 'Food' ]

  // state variable for input and selectedcategory :
  const [selectedCategory, setSelectedCategory] = useState('General')
  const [input, setInput] = useState('')

  // other state variables :
  const [loading, setLoading] = useState(false)
  const [content, setContent] = useState('')

  const {getToken} = useAuth()  

  const onSubmitHandler = async(e) =>{
    e.preventDefault();

    try {
      setLoading(true)
      const prompt = `Generate exactly 7 creative, engaging, and SEO-optimized blog titles for the keyword "${input}" in the category "${selectedCategory}". 

Format: List each title as a separate numbered item (1. Title, 2. Title, etc.). 
Each title should be:
- Catchy and compelling
- SEO-optimized
- Relevant to the keyword and category
- Between 5-10 words

Just provide the numbered list, nothing else.`
      
      // api call :
      const {data} = await axios.post('/api/ai/generate-blog-title', {prompt},
      {headers:{Authorization: `Bearer ${await getToken()}`}} )

      if(data.success){
        setContent(data.content)
      } else{
        toast.error(data.message)

      }

    } catch (error) {
      toast.error(error.message)
    }

    setLoading(false)

  }  

  return (
    // copy paste
    <div className='h-full overflow-y-scroll p-6 flex items-start flex-wrap gap-4 text-slate-700 dark:text-slate-300'>

          {/* left col */}
          <form onSubmit={onSubmitHandler} className='w-full max-w-lg p-4 bg-white rounded-lg border border-gray-200 dark:bg-slate-900 dark:border-slate-800'>
            <div className='flex items-center gap-3'>
              <Sparkles className='w-6 text-[#8E37EB]'/>
              <h1 className='text-xl font-semibold'>AI Title Generator</h1>
            </div>
            <p className='mt-6 text-sm font-medium'>Keyword</p>
    
            <input onChange={(e)=>setInput(e.target.value)} value={input} type="text" className='w-full p-2 px-3 mt-2 outline-none text-sm
            rounded-md border border-gray-300 bg-transparent text-slate-900 dark:text-slate-100 dark:border-slate-700' placeholder='The future of artifical intelligence is...' required />
    
            <p className='mt-4 text-sm font-medium'>Category</p>
    
            <div className='mt-3 flex gap-3 flex-wrap sm:max-w-9/11'>
              {blogCategories.map((item)=>( // para m bs item pass krenge as item are uniuqe
                <span onClick={()=>setSelectedCategory(item)} 
                className={`text-xs px-4 py-1 border rounded-full cursor-pointer ${selectedCategory === item ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300' : 
               'text-gray-500 border-gray-300 dark:text-gray-400 dark:border-slate-700'}`} 
                key={item}>{item}</span>
              ))}
            </div>
            <br/>
    
            <button disabled={loading} className='w-full flex justify-center items-center gap-2
            bg-gradient-to-r from-[#C341F6] to-[#8E37EB] text-white px-4 py-2 mt-6
            text-sm rounded-lg cursor-pointer'>

              {
                loading ? <span className='w-4 h-4 my-1 rounded-full border-2
                border-t-transparent animate-spin'></span> 
                : <Hash className='w-5'/>
              }

              {/* <Hash className='w-5'/> */}
              Generate title
            </button>
    
          </form>

          
          {/* Right col: */}
    
          <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border
          border-gray-200 min-h-96 dark:bg-slate-900 dark:border-slate-800'>
    
            <div className='flex items-center gap-3'>
              <Hash className='w-5 h-5 text-[#8E37EB]'/>
              <h1 className='text-xl font-semibold'>Generated titles</h1>
            </div>

            {

              !content ? (
                
                 <div className='flex-1 flex justify-center items-center'>
                   <div className='text-sm flex flex-col items-center gap-5 text-gray-400 dark:text-gray-500'>
                     <Hash className='w-9 h-9'/>
                     <p>Enter a topic and click "Generate title" to get started</p>
                   </div>
                 </div>                

              ) : (

                <div className='mt-3 flex-1 overflow-auto text-sm text-slate-600 dark:text-slate-300 scrollbar-thin scrollbar-thumb-blue-400 scrollbar-track-gray-100 dark:scrollbar-track-slate-800'>
                  <div className='reset-tw'>
                    <Markdown>{content}</Markdown>
                  </div>
                </div>                

              )

            }



    
            {/* <div className='flex-1 flex justify-center items-center'>
              <div className='text-sm flex flex-col items-center gap-5 text-gray-400'>
                <Hash className='w-9 h-9'/>
                <p>Enter a topic and click "Generate title" to get started</p>
              </div>
            </div> */}
    
          </div>
          
          
        </div>
  )
}

export default BlogTitles
