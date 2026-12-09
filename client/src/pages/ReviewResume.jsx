import { FileText, Sparkles, Send } from 'lucide-react';
import React, { useState, useRef, useEffect } from 'react'

import axios from 'axios'
import { useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import Markdown from 'react-markdown';

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const ReviewResume = () => {

  const [input, setInput] = useState('')


  // after backend:
  const [loading, setLoading] = useState(false)
  const [content, setContent] = useState('')

  // chat state
  const [chatInput, setChatInput] = useState('')
  const [chatHistory, setChatHistory] = useState([])
  const [isChatLoading, setIsChatLoading] = useState(false)
  const [resumeUploaded, setResumeUploaded] = useState(false)

  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isChatLoading]);

  const {getToken} = useAuth()  

  const onSubmitHandler = async(e) =>{
    e.preventDefault();

    try {

      setLoading(true)

      const formData =  new FormData()
      formData.append('resume', input)

      const {data} = await axios.post('/api/ai/resume-review', formData ,
      {headers:{Authorization: `Bearer ${await getToken()}`}} )

      if(data.success){
        setContent(data.content)
        setResumeUploaded(true) // Enable chat
        setChatHistory([]) // Reset chat
      } else{
        toast.error(data.message)
      }       
      
    } catch (error) {
      toast.error(error.message)
    }

    setLoading(false)

  } 

  const handleChat = async(e) => {
    e.preventDefault();
    if(!chatInput.trim()) return;

    const userMessage = chatInput;
    setChatInput('');
    setChatHistory(prev => [...prev, {role: 'user', content: userMessage}]);
    setIsChatLoading(true);

    try {
      const {data} = await axios.post('/api/ai/chat-with-resume', 
        { prompt: userMessage },
        {headers:{Authorization: `Bearer ${await getToken()}`}}
      );

      if(data.success) {
        setChatHistory(prev => [...prev, {role: 'ai', content: data.content}]);
      } else {
        toast.error(data.message);
        setChatHistory(prev => [...prev, {role: 'ai', content: 'Error: ' + data.message}]);
      }
    } catch (error) {
      toast.error(error.message);
      setChatHistory(prev => [...prev, {role: 'ai', content: 'Error: ' + error.message}]);
    }
    
    setIsChatLoading(false);
  }

  return (
    // copy paste :
    <div className='h-full overflow-y-scroll p-6 flex items-start flex-wrap gap-4 text-slate-700 dark:text-slate-300'>
          {/* left col */}
          <form onSubmit={onSubmitHandler} className='w-full max-w-lg p-4 bg-white rounded-lg border border-gray-200 dark:bg-slate-900 dark:border-slate-800'>
            <div className='flex items-center gap-3'>
              <Sparkles className='w-6 text-[#00DA83]'/>
              <h1 className='text-xl font-semibold'>Resume Review</h1>
            </div>
            <p className='mt-6 text-sm font-medium'>Upload Resume</p>
            
            {/* input for file(pdf) upload: */}
            <input onChange={(e)=>setInput(e.target.files[0])} type='file' accept='application/pdf' className='w-full p-2 px-3 mt-2 outline-none text-sm
            rounded-md border border-gray-300 text-gray-600 bg-transparent dark:text-slate-100 dark:border-slate-700' required />

            <p className='text-xs text-gray-500 font-light mt-1 dark:text-gray-400'>Supports PDF resume only.</p>
    
    
            <button disabled={loading} className='w-full flex justify-center items-center gap-2
            bg-gradient-to-r from-[#00DA83] to-[#009BB3] text-white px-4 py-2 mt-6
            text-sm rounded-lg cursor-pointer'>

              {
                loading ? <span className='w-4 h-4 my-1 rounded-full border-2
                border-t-transparent animate-spin'></span>
                : <FileText className='w-5'/>

              } 

              {/* <FileText className='w-5'/> */}
              Review Resume
            </button>
    
          </form>
          {/* Right col: */}
    
          <div className='w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border
          border-gray-200 min-h-96 dark:bg-slate-900 dark:border-slate-800'>
    
            <div className='flex items-center gap-3'>
              <FileText className='w-5 h-5 text-[#00DA83]'/>
              <h1 className='text-xl font-semibold'>Analysis Results</h1>
            </div>


            { 

              !content ? (

                 <div className='flex-1 flex justify-center items-center'>
                   <div className='text-sm flex flex-col items-center gap-5 text-gray-400 dark:text-gray-500'>
                     <FileText className='w-9 h-9'/>
                     <p>Upload a resume and click "Review Resume" to get started</p>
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
                <FileText className='w-9 h-9'/>
                <p>Upload a resume and click "Review Resume" to get started</p>
              </div>
            </div> */}
    
          </div>
          
          {/* Chat Section (Full Width below) */}
          {resumeUploaded && (
            <div className='w-full mt-4 p-4 bg-white rounded-lg flex flex-col border border-gray-200 dark:bg-slate-900 dark:border-slate-800'>
              <div className='flex items-center gap-3 mb-4'>
                <Sparkles className='w-5 h-5 text-[#00DA83]'/>
                <h1 className='text-xl font-semibold'>Chat with Resume</h1>
              </div>

              {/* Chat History */}
              <div className='flex-1 min-h-[300px] max-h-[500px] overflow-y-auto mb-4 pr-2 space-y-4 scrollbar-thin scrollbar-thumb-blue-400 scrollbar-track-gray-100 dark:scrollbar-track-slate-800'>
                {chatHistory.length === 0 ? (
                   <p className="text-gray-400 dark:text-gray-500 text-sm italic text-center mt-10">Ask any question about the resume!</p>
                ) : (
                  chatHistory.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                       <div className={`p-3 rounded-lg max-w-[80%] text-sm ${msg.role === 'user' ? 'bg-[#00DA83] text-white' : 'bg-gray-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}>
                         <div className="reset-tw">
                           <Markdown>{msg.content}</Markdown>
                         </div>
                       </div>
                    </div>
                  ))
                )}
                {isChatLoading && (
                  <div className="flex justify-start">
                    <div className="p-3 rounded-lg bg-gray-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Chat Input */}
              <form onSubmit={handleChat} className='flex gap-2 items-center'>
                <input 
                  type="text" 
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask a question..."
                  className='flex-1 p-3 rounded-lg border border-gray-300 dark:border-slate-700 bg-transparent text-sm outline-none dark:text-white'
                />
                <button 
                  disabled={isChatLoading || !chatInput.trim()}
                  type="submit"
                  className='p-3 bg-gradient-to-r from-[#00DA83] to-[#009BB3] text-white rounded-lg disabled:opacity-50'
                >
                  <Send className='w-5 h-5' />
                </button>
              </form>
            </div>
          )}
          
        </div>


  )
}

export default ReviewResume
