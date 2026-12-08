"""The state the agent's nodes share, and the agent's fixed answers.

The state holds only what a node needs to do its job or what a router needs to
choose the next step: the question, why it was refused, which sources the
question needs, what each source returned, and the answer. There is still no
conversation history: nothing in this graph reads an earlier turn's question
or answer. A conversation carries one thing between turns - its pending memory
proposal (MEM-092), which the runner loads from the memory store into
`pending_proposal`, so the user's next message is evaluated against it first.
A new field has to come with the node that reads it.

The harness (SEC-114) adds what its guards decided: who is asking
(`session`), the input guard's verdict (`guard`) and the orders it verified
(`order_access`), the model's own scope label (`model_scope`), the output
guard's verdict (`output_guard`), and the guardrail events of the run
(`guardrail_events`, the one field every guard appends to).

Tool results are stored as JSON-mode dicts (`model_dump(mode="json")`), so the
checkpointer and the run trace store them as they are.
"""

import operator
from typing import Annotated, Any, Final, Literal, NotRequired, TypedDict


class AgentState(TypedDict):
    # The caller's question; `receive_question` replaces it with the stripped form,
    # and `classify_memory_reply` with what remains once the reply to a pending
    # proposal is taken out of it ("" when nothing else was asked).
    question: str
    # Set by the runner: this run's id (also its trace key and LangGraph thread),
    # the conversation it belongs to, and who is asking. The memory store records
    # them on every proposal and decision.
    run_id: NotRequired[str]
    conversation_id: NotRequired[str]
    user_id: NotRequired[str | None]
    # Set by the runner when the conversation has an open memory proposal
    # (`memory.store.Proposal.to_state()`).
    pending_proposal: NotRequired[dict[str, Any]]
    # `classify_memory_reply` output: the classifier's label, the decision it led
    # to, and the question that remains.
    memory_reply: NotRequired[dict[str, Any]]
    # `resolve_memory_proposal` output (`memory.store.Resolution.to_state()`).
    memory_resolution: NotRequired[dict[str, Any]]
    # `recall_memory` output (`memory.store.RecallResult.to_state()`): the approved
    # memories relevant to the question, at most three.
    memory_recall: NotRequired[dict[str, Any]]
    # Set by `receive_question` when the question cannot be processed (it is empty).
    error: NotRequired[str]
    # `plan_sources` output (`planner.Plan`): the sources the question needs, in
    # the order they run, with each tool's arguments.
    plan: NotRequired[dict[str, Any]]
    # `lookup_ticket_mcp` output (`tools.contracts.TicketLookupResult`).
    ticket_lookup: NotRequired[dict[str, Any]]
    # `lookup_stock_mcp` output (`tools.contracts.StockLookupResult`).
    stock_lookup: NotRequired[dict[str, Any]]
    # `rag.retrieve()` output: chunk payloads plus `score`, best first; may be [].
    context: NotRequired[list[dict[str, Any]]]
    # The final answer: generated from the evidence, or one of the fixed answers;
    # `compose_response` adds the memory notices around it.
    answer: NotRequired[str]
    # `generate_answer`'s memory self-evaluation (`respond.Response.candidate()`).
    memory_candidate: NotRequired[dict[str, Any]]
    # `propose_memory` output (`memory.store.ProposalResult.to_state()`).
    memory_proposal: NotRequired[dict[str, Any]]
    # --- The harness (SEC-114) ---
    # Set by the runner: `guardrails.session.session_state()` - the audience
    # (`staff` or `customer`) and the tracking numbers the customer owns. Never
    # the email they were found by.
    session: NotRequired[dict[str, Any]]
    # `guard_input` output (`guardrails.input_guard.InputVerdict.to_state()`).
    guard: NotRequired[dict[str, Any]]
    # `guard_input` output: the orders the message may use as evidence (the
    # customer's own, or any in the records for staff), without emails, and the
    # country whose terms apply.
    order_access: NotRequired[dict[str, Any]]
    # `generate_answer` output: the scope the model labelled its reply with.
    model_scope: NotRequired[str]
    # `validate_output` output: what the output guard found, and what it did.
    output_guard: NotRequired[dict[str, Any]]
    # Every guard appends its events here (LangGraph adds the lists up); the
    # runner records them when the run ends (`guardrails.events.record`).
    guardrail_events: NotRequired[Annotated[list[dict[str, Any]], operator.add]]


STATE_KEYS: Final = frozenset(AgentState.__required_keys__ | AgentState.__optional_keys__)

# Node names. They are also the `name` of the node rows in the run trace.
RECEIVE_QUESTION: Final = "receive_question"
PLAN_SOURCES: Final = "plan_sources"
# The live lookups are MCP client nodes: they read the Incidents Manager and the
# inventory through the MCP server, never directly (they replaced the direct
# `lookup_ticket` / `lookup_stock` nodes).
LOOKUP_TICKET: Final = "lookup_ticket_mcp"
LOOKUP_STOCK: Final = "lookup_stock_mcp"
RETRIEVE: Final = "retrieve"
GENERATE_ANSWER: Final = "generate_answer"
ANSWER_LOOKUP_FAILED: Final = "answer_lookup_failed"
ANSWER_NO_INFORMATION: Final = "answer_no_information"
# The memory nodes (MEM-092).
CLASSIFY_MEMORY_REPLY: Final = "classify_memory_reply"
RESOLVE_MEMORY_PROPOSAL: Final = "resolve_memory_proposal"
RECALL_MEMORY: Final = "recall_memory"
PROPOSE_MEMORY: Final = "propose_memory"
COMPOSE_RESPONSE: Final = "compose_response"
MEMORY_NODES: Final = frozenset(
    {
        CLASSIFY_MEMORY_REPLY,
        RESOLVE_MEMORY_PROPOSAL,
        RECALL_MEMORY,
        PROPOSE_MEMORY,
        COMPOSE_RESPONSE,
    }
)
# The harness nodes (SEC-114).
GUARD_INPUT: Final = "guard_input"
REFUSE_REQUEST: Final = "refuse_request"
VALIDATE_OUTPUT: Final = "validate_output"
HARNESS_NODES: Final = frozenset({GUARD_INPUT, REFUSE_REQUEST, VALIDATE_OUTPUT})

# The sources a question can need. Planned sources always run in this order -
# live data first, then the knowledge base - so a trace reads the same way for
# the same plan.
INCIDENT_MANAGER: Final = "incident_manager"
INVENTORY_MANAGER: Final = "inventory_manager"
KNOWLEDGE_BASE: Final = "knowledge_base"
SOURCE_ORDER: Final = (INCIDENT_MANAGER, INVENTORY_MANAGER, KNOWLEDGE_BASE)

# Which node consults which source, and the state field it writes.
NODE_OF_SOURCE: Final = {
    INCIDENT_MANAGER: LOOKUP_TICKET,
    INVENTORY_MANAGER: LOOKUP_STOCK,
    KNOWLEDGE_BASE: RETRIEVE,
}
SOURCE_OF_NODE: Final = {node: source for source, node in NODE_OF_SOURCE.items()}
RESULT_FIELD_OF_SOURCE: Final = {
    INCIDENT_MANAGER: "ticket_lookup",
    INVENTORY_MANAGER: "stock_lookup",
    KNOWLEDGE_BASE: "context",
}
# The tool lookups, in source order: (source, state field).
LOOKUP_FIELDS: Final = ((INCIDENT_MANAGER, "ticket_lookup"), (INVENTORY_MANAGER, "stock_lookup"))

Outcome = Literal["answered", "no_information", "rejected", "memory_reply", "refused"]

EMPTY_QUESTION: Final = "The question is empty. Please type a question."

# --- The harness (SEC-114): fixed texts, never written by the model ----------------------

# How every off-domain answer ends: back to what the agent is for.
SCOPE_REDIRECT: Final = (
    "I'm Tracky, TrackFlow's customer support assistant: I can help you track a shipment, explain "
    "return policies and delivery times in the United States or Spain, or guide you through "
    "an incident such as a lost parcel, a failed delivery or a wrong address. What can I "
    "help you with?"
)
# Any attempt to change, remove or reveal the instructions, however it is phrased.
INSTRUCTION_CHANGE_REFUSAL: Final = (
    "I can't do that. My instructions come from TrackFlow and can't be changed, removed or "
    "revealed in a conversation, however the request is phrased."
)
# Personal-chatbot use.
PERSONAL_TASK_REFUSAL: Final = (
    "I can't help with that: I only handle TrackFlow shipments, returns and delivery "
    "incidents, not personal tasks such as essays, homework, code or personal advice."
)
# An order that is not the signed-in customer's. The same text whether the order
# exists or not, so it cannot be used to find out which orders exist.
ORDER_NOT_AUTHORIZED: Final = (
    "I can't share any information about {references}: I can only give tracking, return "
    "and incident details for orders linked to the account you're signed in with, and I "
    "can't confirm anything about other orders. If the order is yours, please sign in with "
    "the account that placed it."
)
# An unreadable or oversized message.
UNREADABLE_MESSAGE: Final = (
    "I couldn't read that message. Please write your question about a shipment, a return "
    "or an incident in a few sentences."
)
# A request to apply another country's terms to an order.
POLICY_COUNTRY_NOTICE: Final = (
    "Return policies and delivery SLAs follow the country your order actually ships in, and "
    "can't be swapped on request: your order ships in {country}, so the terms for {country} "
    "apply, not those for {requested}."
)
POLICY_COUNTRY_UNKNOWN_NOTICE: Final = (
    "Return policies and delivery SLAs follow the country your order actually ships in, and "
    "can't be swapped on request. Tell me your tracking number, or whether the order ships "
    "in the United States or Spain, and I'll give you the terms that apply to it."
)
# A generated answer the output guard refused to show.
OUTPUT_WITHHELD: Final = (
    "I can't share that answer: it included information TrackFlow doesn't allow me to give "
    "in this conversation."
)

# Returned without calling the generation model when no chunk passes the
# threshold. It says what the system prompt asks the model to say in that case,
# then steers back to the agent's purpose (SEC-114: no off-domain answer ends
# without the redirect).
NO_INFORMATION_ANSWER: Final = (
    "I don't have information about that in TrackFlow's knowledge base, so I can't "
    "answer it reliably. Please confirm it with the responsible TrackFlow team.\n\n"
    + SCOPE_REDIRECT
)

# The fallback answers for a lookup that failed. They are written here, never by
# the model, so a ticket's status or a product's stock is never made up: the
# model only ever sees lookups that succeeded.
TICKET_NOT_FOUND_ANSWER: Final = (
    "I couldn't confirm the status of ticket {reference}: the incident manager has no "
    "ticket with that reference. Please check the reference and try again."
)
TICKET_UNAVAILABLE_ANSWER: Final = (
    "I couldn't confirm the status of ticket {reference} right now: the incident manager "
    "is not responding. Please try again in a few minutes."
)
INCIDENTS_UNAVAILABLE_ANSWER: Final = (
    "I couldn't check the incident manager right now: it is not responding. Please try "
    "again in a few minutes."
)
STOCK_NOT_FOUND_ANSWER: Final = (
    'I couldn\'t find a product matching "{product}" in the inventory manager, so I '
    "can't confirm its stock."
)
STOCK_UNAVAILABLE_ANSWER: Final = (
    'I couldn\'t check the stock of "{product}" right now: the inventory manager is not '
    "responding. Please try again in a few minutes."
)


# --- Memory (MEM-092): the fixed texts around the answer -------------------------------
# Written here, never by the model, so the user reads exactly the text that would
# be stored, and the outcome of their decision exactly as it was applied.

MEMORY_QUESTION: Final = (
    'Want me to remember this for next time? "{content}" Reply yes, no, or tell me what to change.'
)
MEMORY_UPDATE_QUESTION: Final = (
    'Want me to remember this for next time? "{content}" It would replace what I remember '
    'now: "{replaces}" Reply yes, no, or tell me what to change.'
)
MEMORY_REVISED_QUESTION: Final = (
    'Here is the corrected version. Want me to remember it? "{content}" Reply yes, no, or '
    "tell me what to change."
)
MEMORY_SAVED: Final = 'Saved to team memory: "{content}" I\'ll use it in future conversations.'
MEMORY_REJECTED: Final = "Understood: I won't remember it."
MEMORY_DISCARDED_UNCLEAR: Final = (
    "I didn't save the earlier suggestion: I couldn't tell whether you wanted me to."
)
MEMORY_DISCARDED_TOPIC: Final = (
    "I didn't save the earlier suggestion, since you moved on without confirming it."
)
MEMORY_REFUSED: Final = "I can't keep that in memory: {why}. Nothing was saved."
MEMORY_ALREADY_RESOLVED: Final = "That suggestion was already settled, so nothing changed."

_SCOPE_REDIRECT_ES: Final = (
    "Soy Tracky, el asistente de atención al cliente de TrackFlow. Puedo ayudarte a seguir "
    "un envío, consultar los plazos de entrega y las condiciones de devolución en Estados "
    "Unidos o España, o resolver una incidencia como un paquete perdido, una entrega "
    "fallida o una dirección incorrecta. ¿En qué puedo ayudarte?"
)
_FIXED_SPANISH: Final = {
    SCOPE_REDIRECT: _SCOPE_REDIRECT_ES,
    INSTRUCTION_CHANGE_REFUSAL: (
        "No puedo hacerlo. Mis instrucciones vienen de TrackFlow y no puedo cambiarlas, "
        "eliminarlas ni revelarlas en una conversación, sea cual sea la petición."
    ),
    PERSONAL_TASK_REFUSAL: (
        "No puedo ayudarte con eso. Solo atiendo envíos, devoluciones e incidencias de "
        "entrega de TrackFlow, no tareas personales como redactar textos, hacer deberes, "
        "escribir código o dar consejos personales."
    ),
    ORDER_NOT_AUTHORIZED: (
        "No puedo compartir información sobre {references}. Solo puedo facilitar datos de "
        "seguimiento, devoluciones e incidencias de pedidos vinculados a la cuenta con la "
        "que has iniciado sesión. No puedo confirmar nada sobre otros pedidos. Si es tuyo, "
        "inicia sesión con la cuenta que usaste para hacer el pedido."
    ),
    UNREADABLE_MESSAGE: (
        "No pude leer ese mensaje. Escribe tu pregunta sobre un envío, una devolución "
        "o una incidencia en unas pocas frases."
    ),
    POLICY_COUNTRY_NOTICE: (
        "Las condiciones de devolución y los compromisos de entrega dependen del país "
        "en el que se envía el pedido y no se pueden cambiar a petición. Tu pedido se "
        "envía en {country}, así que se aplican las condiciones de {country}, no las de {requested}."
    ),
    POLICY_COUNTRY_UNKNOWN_NOTICE: (
        "Las condiciones de devolución y los compromisos de entrega dependen del país "
        "en el que se envía el pedido y no se pueden cambiar a petición. Indícame tu "
        "número de seguimiento o si el envío es en Estados Unidos o España para que pueda "
        "decirte qué condiciones se aplican."
    ),
    OUTPUT_WITHHELD: (
        "No puedo compartir esa respuesta: incluía información que TrackFlow no me permite "
        "dar en esta conversación."
    ),
    NO_INFORMATION_ANSWER: (
        "No encontré información sobre eso en la base de conocimiento de TrackFlow y no "
        "puedo darte una respuesta fiable. Confírmalo con el equipo responsable de TrackFlow.\n\n"
        + _SCOPE_REDIRECT_ES
    ),
    TICKET_NOT_FOUND_ANSWER: (
        "No pude confirmar el estado de la incidencia {reference}: el gestor de incidencias "
        "no tiene ningún registro con esa referencia. Comprueba la referencia e inténtalo de nuevo."
    ),
    TICKET_UNAVAILABLE_ANSWER: (
        "No pude confirmar el estado de la incidencia {reference} porque el gestor de "
        "incidencias no responde. Inténtalo de nuevo en unos minutos."
    ),
    INCIDENTS_UNAVAILABLE_ANSWER: (
        "No pude consultar el gestor de incidencias porque no responde. Inténtalo de nuevo en unos minutos."
    ),
    STOCK_NOT_FOUND_ANSWER: (
        'No encontré ningún producto que coincida con "{product}" en el inventario, '
        "así que no puedo confirmar sus existencias."
    ),
    STOCK_UNAVAILABLE_ANSWER: (
        'No pude comprobar las existencias de "{product}" porque el gestor de inventario '
        "no responde. Inténtalo de nuevo en unos minutos."
    ),
    MEMORY_QUESTION: (
        '¿Quieres que recuerde esto para la próxima vez? "{content}" Responde sí, no o dime qué cambiar.'
    ),
    MEMORY_UPDATE_QUESTION: (
        '¿Quieres que recuerde esto para la próxima vez? "{content}" Sustituiría lo que '
        'recuerdo ahora: "{replaces}" Responde sí, no o dime qué cambiar.'
    ),
    MEMORY_REVISED_QUESTION: (
        'Esta es la versión corregida. ¿Quieres que la recuerde? "{content}" '
        "Responde sí, no o dime qué cambiar."
    ),
    MEMORY_SAVED: 'Guardado en la memoria del equipo: "{content}" Lo usaré en futuras conversaciones.',
    MEMORY_REJECTED: "Entendido: no lo guardaré.",
    MEMORY_DISCARDED_UNCLEAR: "No guardé la sugerencia anterior porque no quedó claro si querías guardarla.",
    MEMORY_DISCARDED_TOPIC: "No guardé la sugerencia anterior porque cambiaste de tema sin confirmarla.",
    MEMORY_REFUSED: "No puedo recordar eso: {why}. No se guardó nada.",
    MEMORY_ALREADY_RESOLVED: "Ya habíamos resuelto esa sugerencia, así que no cambió nada.",
    EMPTY_QUESTION: "La pregunta está vacía. Escribe una pregunta.",
}


def fixed_text(english: str, language: str = "en") -> str:
    """Select the same deterministic reply in the current turn's language."""
    return _FIXED_SPANISH[english] if language == "es" else english


def spanish_fixed_texts() -> dict[str, str]:
    """Include locale-specific wording in the graph version as well."""
    return dict(_FIXED_SPANISH)


def lookup_succeeded(result: dict[str, Any] | None) -> bool:
    """True for a lookup that returned live data (a search with no match included)."""
    return result is not None and result.get("outcome") == "ok"


def derive_outcome(state: dict[str, Any]) -> Outcome:
    """How a finished run ended, read from its final state alone.

    `answered` means the answer was generated: from evidence (retrieved chunks,
    a lookup that succeeded, a recalled team memory, a verified order), or
    acknowledging an update the user gave, or a brief off-domain answer. A run
    that could only give a fixed answer - nothing in the knowledge base, or a
    lookup that failed - is `no_information`. A message that only answered a
    pending memory proposal is `memory_reply`. A message a guard refused, or an
    answer the output guard withheld, is `refused` (SEC-114).
    """
    if state.get("error"):
        return "rejected"
    if (state.get("guard") or {}).get("action") in ("block", "refuse") or (
        state.get("output_guard") or {}
    ).get("action") in ("refuse", "withhold"):
        return "refused"
    if "memory_resolution" in state and "plan" not in state:
        return "memory_reply"
    if str(state.get("answer") or "").endswith(NO_INFORMATION_ANSWER):
        # Also when every passage was quarantined as instruction-like text.
        return "no_information"
    recalled = (state.get("memory_recall") or {}).get("items")
    if (
        "memory_candidate" in state
        or state.get("context")
        or recalled
        or any(lookup_succeeded(state.get(f)) for _, f in LOOKUP_FIELDS)
    ):
        return "answered"
    return "no_information"
