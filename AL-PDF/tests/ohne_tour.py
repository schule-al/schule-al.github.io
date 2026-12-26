"""Schaltet die Tour für Tests ab: vor den App-Tests importieren."""
from playwright.sync_api import Page
_goto=Page.goto
def goto(self,*a,**k):
    self.add_init_script("addEventListener('DOMContentLoaded',()=>{try{localStorage.setItem('alpdf-tour','true')}catch{}})");return _goto(self,*a,**k)
Page.goto=goto

from playwright.async_api import Page as APage
_agoto=APage.goto
async def agoto(self,*a,**k):
    await self.add_init_script("addEventListener('DOMContentLoaded',()=>{try{localStorage.setItem('alpdf-tour','true')}catch{}})");return await _agoto(self,*a,**k)
APage.goto=agoto
