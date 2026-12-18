import { useChatConnected } from '../hooks/useChatConnected'

type ChatDemoProps = { reduce: boolean }

const bubble = 'py-[7px] px-[18px] border-2 rounded-control shadow-[3px_3px_0_var(--color-demo-bubble-shadow)]'

export const ChatDemo = ({ reduce }: ChatDemoProps) => {
  const connected = useChatConnected(reduce)

  return (
    <>
      <div className={`${bubble} mr-[24%] bg-demo-bubble`}>Still there?</div>
      <div>{connected ? 'Connected' : 'Reconnecting…'}</div>
      <div className={`${bubble} ml-[24%] bg-demo-reply animate-[appear_.24s_1.4s_both]`}>Yes, I’m back!</div>
    </>
  )
}
