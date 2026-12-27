<div class="trashcols">
	{{#each items as | item |}}
		<div class="{{item.rowClass}} trashcol">
			<span class="trashtype" style="color:{{item.accent}}">{{item.trashType}}</span>
			{{#if item.binUri}}<img class="trashcan" src="{{item.binUri}}" alt="" />{{/if}}
			<span class="trashdate"{{#if item.dateColor}} style="color:{{item.dateColor}}"{{/if}}>{{item.trashDate}}</span>
		</div>
	{{/each}}
</div>
