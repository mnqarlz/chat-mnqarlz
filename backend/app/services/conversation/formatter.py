"""
Response Formatter for ChatPTP Conversation Service.
Prepares and formats AI responses prior to returning them to API consumers.
"""

class ResponseFormatter:
    """
    Formats and cleans raw output from AI providers.
    Will be expanded in future phases for markdown sanitization, citation embedding, and code block formatting.
    """

    def format_response(self, raw_response: str) -> str:
        """
        Cleans and formats provider output string.

        :param raw_response: Raw text string from AI provider.
        :return: Formatted text string.
        """
        if not raw_response:
            return ""
        return raw_response.strip()
